begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
select id::uuid, email, now(), jsonb_build_object('account_role', role, 'display_name', name, 'terms_version', '2026-12-08')
from (values
  ('00000000-0000-4000-8000-000000000001', 'redvia-test-center@example.com', 'center', 'Centro Test'),
  ('00000000-0000-4000-8000-000000000002', 'redvia-test-outside@example.com', 'center', 'Centro Externo'),
  ('00000000-0000-4000-8000-000000000003', 'redvia-test-person@example.com', 'professional', 'Profesional Test'),
  ('00000000-0000-4000-8000-000000000004', 'redvia-test-other@example.com', 'admin', 'Profesional Externo'),
  ('00000000-0000-4000-8000-000000000005', 'redvia-test-staff@example.com', 'professional', 'Comercial Test'),
  ('00000000-0000-4000-8000-000000000006', 'redvia-test-admin@example.com', 'professional', 'Administración Test'),
  ('00000000-0000-4000-8000-000000000007', 'redvia-test-viewer@example.com', 'center', 'Lectura Test')
) as fixtures(id, email, role, name);

update public.profiles set role = 'commercial' where id = '00000000-0000-4000-8000-000000000005';
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000000006';

select is((select role from public.profiles where id = '00000000-0000-4000-8000-000000000004'),
  'professional', 'La metadata de registro no concede roles internos');
select throws_ok($$insert into auth.users (id, email) values (gen_random_uuid(),'redvia-test-no-terms@example.com')$$,
  '23514', 'TERMS_REQUIRED', 'El registro requiere aceptación de términos');
select ok((select terms_accepted_at is not null from public.profiles where id = '00000000-0000-4000-8000-000000000003'), 'Se conserva la aceptación de términos');

set local role anon;
select throws_ok($$select * from public.opportunities$$, '42501', null, 'Anon no accede a las solicitudes internas');
select throws_ok($$select public.receive_contact('Alguien','other@example.com','other','Texto que intenta saltar CAPTCHA')$$,
  '42501', null, 'El RPC de contacto exige acceso de servicio');
select throws_ok($$select * from public.published_opportunities()$$,'42501',null,'El listado no está expuesto en la API anónima');
set local role service_role;
select is((select count(*) from public.published_opportunities('RedviaSQLUnico')), 0::bigint, 'La publicación requiere resumen explícito');

set local role authenticated;
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select throws_ok($$update public.profiles set role = 'admin'$$, '42501', null, 'Los usuarios no cambian su rol mediante REST');

do $$
begin
  perform set_config('redvia_test.center', public.save_center(null, 'Centro SQL Reservado', 'VS', 'Viña del Mar', array['presencial'],
      'contacto@example.com', 'Descripción interna del centro', array['cardiologia'])::text, true);
  perform set_config('redvia_test.opportunity', public.save_opportunity(null, current_setting('redvia_test.center')::uuid,
    'Búsqueda interna SQL', 'cardiologia', 'presencial', array['lun-am'], 3::smallint, 'jornadas',
    'Descripción privada que permanece en el portal.', 'Requisito suplementario')::text, true);
end;
$$;
select is((select count(*) from public.centers where id = current_setting('redvia_test.center')::uuid), 1::bigint, 'El titular ve su centro');
select throws_ok($$select public.transition_opportunity(current_setting('redvia_test.opportunity')::uuid,'open','RedviaSQLUnico resumen visible')$$,
  'P0001', 'INVALID_TRANSITION', 'Un centro no puede publicar sin revisión');
select lives_ok($$select public.transition_opportunity(current_setting('redvia_test.opportunity')::uuid,'submitted')$$, 'El centro envía la solicitud');
do $$ begin
  perform set_config('redvia_test.team_invite', public.invite_center_member(current_setting('redvia_test.center')::uuid,
    'redvia-test-viewer@example.com', 'viewer')::text, true);
end; $$;

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.centers where id = current_setting('redvia_test.center')::uuid), 0::bigint, 'Otro centro no ve el perfil institucional');
select is((select count(*) from public.opportunities where id = current_setting('redvia_test.opportunity')::uuid), 0::bigint, 'Otro centro no ve la solicitud');
select throws_ok($$select public.accept_center_invitation(current_setting('redvia_test.team_invite')::uuid)$$, '42501','FORBIDDEN',
  'La invitación está vinculada al correo confirmado');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.my_center_invitations()), 1::bigint, 'La cuenta invitada puede ver su invitación');
select lives_ok($$select public.accept_center_invitation(current_setting('redvia_test.team_invite')::uuid)$$, 'La persona invitada obtiene acceso');
select is((select count(*) from public.opportunities where id = current_setting('redvia_test.opportunity')::uuid), 1::bigint, 'Lectura habilitada para integrante');
select throws_ok($$select public.transition_opportunity(current_setting('redvia_test.opportunity')::uuid,'closed')$$,
  '42501', 'FORBIDDEN', 'Lectura no puede cerrar la solicitud');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';
select throws_ok($$select * from public.business_metrics()$$, '42501', 'FORBIDDEN', 'Personal interno requiere MFA');
select is((select count(*) from public.centers where id = current_setting('redvia_test.center')::uuid), 0::bigint, 'RLS oculta centros a personal con AAL1');
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select lives_ok($$select public.transition_opportunity(current_setting('redvia_test.opportunity')::uuid,'open','RedviaSQLUnico busca especialista ambulatorio')$$,
  'Comercial puede abrir y publicar después de MFA');
select throws_ok($$select public.save_content('nosotros','Nuevo título','Resumen del contenido revisado','Texto', true)$$,
  '42501','FORBIDDEN','Comercial no modifica contenido editorial');

select throws_ok($$select * from public.published_opportunities()$$,'42501',null,'La API de usuarios tampoco expone el listado');
set local role service_role;
select is((select count(*) from public.published_opportunities('RedviaSQLUnico')), 1::bigint, 'El servidor ve el resumen aprobado');
select ok((select not (to_jsonb(o) ?| array['center_id','title','description','requirements']) from public.published_opportunities('RedviaSQLUnico') o),
  'La respuesta pública excluye identidad institucional y campos privados');

set local role authenticated;
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select lives_ok($$select public.save_professional('Profesional Test','VS','Vina del Mar',array['presencial'],array['lun-am'],array['jornadas'],
  5::smallint,'Antecedentes privados de ejemplo',true,array['cardiologia'])$$, 'Profesional guarda su perfil');
select is((select count(*) from public.compatible_opportunities() where id = current_setting('redvia_test.opportunity')::uuid),
  1::bigint, 'Perfil encuentra especialidad, ubicación, experiencia, modalidad y bloque compatibles');
select lives_ok($$select public.set_interest(current_setting('redvia_test.opportunity')::uuid,true)$$, 'Puede manifestar interés');
select lives_ok($$select public.request_verification('cardiologia','12345')$$, 'Puede solicitar verificación por especialidad');
select lives_ok($$select public.save_preferences(true)$$, 'Profesional autoriza correo transaccional de actividad');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';
select lives_ok($$select public.save_professional('Profesional Externo','RM','Santiago',array['presencial'],array['mar-pm'],array['agenda'],
  9::smallint,'Perfil de prueba incompatible',true,array['cardiologia'])$$, 'Segundo profesional puede guardar su perfil');
select is((select count(*) from public.compatible_opportunities() where id = current_setting('redvia_test.opportunity')::uuid),
  0::bigint, 'Se excluye el perfil presencial de otra región y sin bloque compatible');
select throws_ok($$select public.set_interest(current_setting('redvia_test.opportunity')::uuid,true)$$,'P0001','INCOMPATIBLE',
  'Un perfil incompatible no puede forzar su postulación');
select is((select count(*) from public.professional_profiles where user_id = '00000000-0000-4000-8000-000000000003'),
  0::bigint, 'Un profesional no lee el perfil de otro');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select is((select score from public.opportunity_matches(current_setting('redvia_test.opportunity')::uuid)),70, 'La coincidencia pendiente aparece con puntaje ponderado');
select is((select count(*) from public.professional_directory('Profesional Test', 'VS', 'cardiologia', 'pending')),1::bigint,'El directorio permite filtrar verificaciones pendientes');
select is((select count(*) from public.verifications where professional_id = '00000000-0000-4000-8000-000000000003'), 0::bigint, 'Comercial solo recibe estado de verificación');
select throws_ok($$select public.invite_professional(current_setting('redvia_test.opportunity')::uuid,'00000000-0000-4000-8000-000000000003')$$,
  'P0001','INCOMPATIBLE','El profesional pendiente no puede recibir presentación');
select throws_ok($$select public.review_verification('00000000-0000-4000-8000-000000000003','cardiologia',now(),'verified','Control del registro RNPI')$$,
  '42501','FORBIDDEN','Solo administración verifica especialidades');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.review_verification('00000000-0000-4000-8000-000000000003','cardiologia',now() - interval '1 minute','verified','Control del registro RNPI')$$,
  'P0001','INVALID_TRANSITION','Una revisión obsoleta no verifica una solicitud posterior');
select lives_ok($$select public.review_verification('00000000-0000-4000-8000-000000000003','cardiologia',
  (select submitted_at from public.verifications where professional_id = '00000000-0000-4000-8000-000000000003'),
  'verified','Registro RNPI encontrado con especialidad y habilitación')$$, 'Administración verifica una solicitud vigente');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select is((select score from public.opportunity_matches(current_setting('redvia_test.opportunity')::uuid)),100,'La verificación incrementa la coincidencia');
do $$ begin
  perform set_config('redvia_test.introduction', public.invite_professional(current_setting('redvia_test.opportunity')::uuid,
    '00000000-0000-4000-8000-000000000003')::text, true);
  perform set_config('redvia_test.terms', ('{"collaboration_kind":"jornadas","fee_clp":42000,"commission_kind":"percent","commission_value":8,"center_share":25,"professional_share":67,"redvia_share":8,"payment_terms":"Pagos mensuales por transferencia","notes":"Condiciones de prueba"}'::jsonb || jsonb_build_object('start_date',current_date-200,'end_date',current_date+200))::text, true);
end; $$;
select throws_ok($$select public.approve_introduction(current_setting('redvia_test.introduction')::uuid)$$,'P0001','CONSENT_REQUIRED',
  'Redvia no puede aprobar antes del consentimiento');
select throws_ok($$select public.issue_proposal(current_setting('redvia_test.introduction')::uuid,current_setting('redvia_test.terms')::jsonb)$$,
  'P0001','CONSENT_REQUIRED','Tampoco puede emitir propuesta antes de aprobación');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.shared_profiles(current_setting('redvia_test.center')::uuid)),0::bigint,'La invitación no revela el perfil');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select is((select organization from public.my_introductions() where id = current_setting('redvia_test.introduction')::uuid),
  'Centro SQL Reservado','El profesional conoce el centro antes de autorizar');
select lives_ok($$select public.set_introduction_consent(current_setting('redvia_test.introduction')::uuid,true)$$,'Profesional autoriza presentación');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.shared_profiles(current_setting('redvia_test.center')::uuid)),0::bigint,'El consentimiento requiere revisión posterior de Redvia');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select lives_ok($$select public.approve_introduction(current_setting('redvia_test.introduction')::uuid)$$,'Redvia aprueba el consentimiento activo');
select throws_ok($$select public.issue_proposal(current_setting('redvia_test.introduction')::uuid,(current_setting('redvia_test.terms')::jsonb || '{"professional_share": 50}'))$$,
  '23514', null,'El reparto inválido se rechaza en la base de datos');
do $$ begin
  perform set_config('redvia_test.proposal', public.issue_proposal(current_setting('redvia_test.introduction')::uuid,
    current_setting('redvia_test.terms')::jsonb)::text, true);
end; $$;
select throws_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,1,'accept')$$,'42501','FORBIDDEN',
  'Redvia no puede aceptar en nombre de las partes');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select full_name from public.shared_profiles(current_setting('redvia_test.center')::uuid)),'Profesional Test','El centro ve solo el perfil autorizado');
select ok((select not (to_jsonb(p) ?| array['registry_number','bio','user_id','email']) from public.shared_profiles(current_setting('redvia_test.center')::uuid) p),
  'El centro no recibe antecedentes de verificación o contacto');
select is((select count(*) from public.professional_profiles where user_id = '00000000-0000-4000-8000-000000000003'),
  0::bigint, 'La presentación no amplía acceso a la tabla privada');
select lives_ok($$select public.post_proposal_message(current_setting('redvia_test.proposal')::uuid,'Confirmen el bloque comercial del lunes.')$$,
  'El centro puede escribir durante la negociación');
select lives_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,1,'accept')$$,'El centro acepta versión 1');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal1"}';
select throws_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,1,'accept')$$,'42501','FORBIDDEN',
  'Un integrante con lectura no modifica la propuesta');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.proposal_messages where proposal_id = current_setting('redvia_test.proposal')::uuid), 1::bigint,
  'El profesional puede leer el hilo comercial compartido');
select lives_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,1,'counter',
  current_setting('redvia_test.terms')::jsonb || '{"fee_clp":45000}')$$,'La contrapropuesta versiona condiciones');
select ok((select center_accepted_at is null and professional_accepted_at is null and current_revision = 2
  from public.proposals where id = current_setting('redvia_test.proposal')::uuid),'La nueva versión reinicia ambas decisiones');
select throws_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,1,'accept')$$,
  'P0001','STALE_PROPOSAL','Se impide aceptar una versión desactualizada');
select lives_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,2,'accept')$$,'El profesional acepta la versión 2');
select is((select count(*) from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid),0::bigint,
  'La aceptación de una sola parte no crea el acuerdo');
select ok((select count(*) > 0 from public.notifications where kind = 'proposal_sent'), 'El destinatario recibe notificación en el portal');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select lives_ok($$select public.respond_to_proposal(current_setting('redvia_test.proposal')::uuid,2,'accept')$$,'El centro acepta la misma versión');
select is((select revision from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid),2,
  'El acuerdo conserva una referencia a la versión aceptada');
select is((select status from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid),'pending_signature',
  'El acuerdo requiere formalización posterior');
select throws_ok($$insert into storage.objects (bucket_id,name) values ('agreements',gen_random_uuid()::text || '/' || gen_random_uuid()::text || '.pdf')$$,
  '42501',null,'Un centro no puede escribir en Storage de acuerdos');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.proposals where id = current_setting('redvia_test.proposal')::uuid),0::bigint,'El centro externo no lee las propuestas');
select is((select count(*) from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid),0::bigint,'El centro externo no lee el acuerdo');
select is((select count(*) from public.crm_records),0::bigint,'Las fichas CRM son privadas');
select is((select count(*) from public.proposal_messages where proposal_id = current_setting('redvia_test.proposal')::uuid), 0::bigint,
  'Otro centro no lee el hilo asociado');
select throws_ok($$select public.queue_crm_reminders()$$,'42501',null,'Un cliente autenticado no ejecuta el programador');
select throws_ok($$select public.claim_notification_emails(gen_random_uuid())$$,'42501',null,'La cola de salida exige rol de servicio');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.transition_agreement((select id from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid),'active')$$,
  'P0001','AGREEMENT_REQUIREMENTS','No se activa un acuerdo sin documento');
do $$ begin
  perform set_config('redvia_test.agreement', (select id::text from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid), true);
  perform set_config('redvia_test.file', current_setting('redvia_test.agreement') || '/00000000-0000-4000-8000-000000000099.pdf', true);
end; $$;
reset role;
insert into storage.objects (bucket_id, name, owner_id, metadata)
values ('agreements', current_setting('redvia_test.file'), '00000000-0000-4000-8000-000000000005', '{"mimetype":"application/pdf"}');

set local role authenticated;
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select lives_ok($$select public.attach_agreement_document(current_setting('redvia_test.agreement')::uuid,current_setting('redvia_test.file'),'Acuerdo real de prueba.pdf')$$,
  'Redvia asocia un archivo propio al acuerdo correspondiente');
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select is((select count(*) from storage.objects where name = current_setting('redvia_test.file')), 1::bigint,
  'El profesional vinculado puede leer el archivo privado exacto');
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is((select count(*) from storage.objects where name = current_setting('redvia_test.file')), 0::bigint,
  'Un centro ajeno no lee el archivo incluso si conoce su ruta');
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select lives_ok($$select public.update_crm((select id from public.crm_records where center_id = current_setting('redvia_test.center')::uuid),
  'active','00000000-0000-4000-8000-000000000005','Contacto de prueba','Canal comercial')$$,'Comercial administra el CRM');
select lives_ok($$select public.add_crm_activity((select id from public.crm_records where center_id = current_setting('redvia_test.center')::uuid),
  'reminder','Revisar el acuerdo con el centro test',(now() at time zone 'America/Santiago')::date)$$,'Comercial registra recordatorios');
select is((select count(*) from public.audit_events),0::bigint,'Comercial no lee la auditoría global');

-- Exercise business settlement rules on a multi-month synthetic agreement.
select lives_ok($$select public.transition_agreement(current_setting('redvia_test.agreement')::uuid,'active')$$,'Activar acuerdo con su documento firmado');
select throws_ok($$select public.set_billing_terms(current_setting('redvia_test.agreement')::uuid,current_date,1000,'none',0,50,null,'Anexo')$$,'42501','FORBIDDEN','El equipo comercial no cambia condiciones financieras');
reset role;
update public.agreements set activated_at=now()-interval '4 months' where id=current_setting('redvia_test.agreement')::uuid;
do $$ begin perform set_config('redvia_test.period',date_trunc('month',now() at time zone 'America/Santiago')::date::text,true); end $$;
set local role authenticated;
set local "request.jwt.claims"='{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal2"}';
do $$
declare a uuid:=current_setting('redvia_test.agreement')::uuid; m date:=current_setting('redvia_test.period')::date;
begin
  perform public.set_billing_terms(a,(m-interval '3 months')::date,1000,'shares',0,30,60,'Anexo reparto');
  perform public.set_billing_terms(a,(m-interval '2 months')::date,1000,'fixed_visit',20,30,null,'Anexo comisión por consulta');
  perform public.set_billing_terms(a,(m-interval '1 month')::date,1000,'fixed_month',100,30,null,'Anexo fijo mensual');
  perform public.set_billing_terms(a,m,1000,'percent',10,30,null,'Anexo porcentual');
end $$;
select throws_ok($$select public.set_billing_terms(current_setting('redvia_test.agreement')::uuid,current_setting('redvia_test.period')::date,1000,'shares',10,30,60,'Inválido')$$,'23514',null,'Un reparto explícito no puede añadir otra comisión');
select throws_ok($$select public.record_month(current_setting('redvia_test.agreement')::uuid,(current_setting('redvia_test.period')::date-interval '1 month')::date,0)$$,'P0001','COMMISSION_EXCEEDS_TOTAL','Una comisión fija no produce saldos negativos');
do $$
declare a uuid:=current_setting('redvia_test.agreement')::uuid; m date:=current_setting('redvia_test.period')::date;
begin
  perform public.record_month(a,(m-interval '3 months')::date,5);
  perform public.record_month(a,(m-interval '2 months')::date,5);
  perform public.record_month(a,(m-interval '1 month')::date,5);
  perform set_config('redvia_test.month_id',public.record_month(a,m,5)::text,true);
end $$;
select is((select array_agg(redvia_clp order by period) from public.finance_report() where agreement_id=current_setting('redvia_test.agreement')::uuid),array[500,100,100,500]::bigint[],'Cuatro modelos calculan una sola comisión');
select is((select center_clp from public.finance_report() where id=current_setting('redvia_test.month_id')::uuid),1350::bigint,'El reparto porcentual se calcula sobre el saldo tras la comisión');
select throws_ok($$select public.record_month(current_setting('redvia_test.agreement')::uuid,current_setting('redvia_test.period')::date,4,0)$$,'P0001','LOCKED_PERIOD','Dos editores no sobrescriben el mismo mes');
select throws_ok($$select public.set_billing_terms(current_setting('redvia_test.agreement')::uuid,current_setting('redvia_test.period')::date,2000,'none',0,10,null,'Nuevo anexo')$$,'P0001','LOCKED_PERIOD','La liquidación conserva el arancel utilizado');
select lives_ok($$select public.approve_month(current_setting('redvia_test.month_id')::uuid,1)$$,'Una liquidación revisada pasa a cobro');
select lives_ok($$select public.record_payment(current_setting('redvia_test.month_id')::uuid,'redvia',500,current_setting('redvia_test.period')::date,'Ref A')$$,'Registra pago de la comisión');
select lives_ok($$select public.record_payment(current_setting('redvia_test.month_id')::uuid,'redvia',500,current_setting('redvia_test.period')::date,'ref a')$$,'Una transferencia repetida es idempotente');
select throws_ok($$select public.record_payment(current_setting('redvia_test.month_id')::uuid,'redvia',1,current_setting('redvia_test.period')::date,'Ref B')$$,'P0001','PAYMENT_AMOUNT','No se excede lo debido a una parte');
select is((select paid_clp from public.finance_report() where id=current_setting('redvia_test.month_id')::uuid),500::bigint,'El historial contabiliza el pago una sola vez');
set local "request.jwt.claims"='{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.finance_report() where agreement_id=current_setting('redvia_test.agreement')::uuid),0::bigint,'Otro centro no ve el reporte');
select is((select count(*) from public.finance_payments where settlement_id=current_setting('redvia_test.month_id')::uuid),0::bigint,'Otro centro no ve pagos');
select throws_ok($$select public.record_month(current_setting('redvia_test.agreement')::uuid,current_setting('redvia_test.period')::date,1)$$,'42501','FORBIDDEN','Otro centro no declara actividad');

set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select lives_ok($$select public.set_introduction_consent(current_setting('redvia_test.introduction')::uuid,false)$$,'Profesional puede revocar presentación');
select throws_ok($$select public.post_proposal_message(current_setting('redvia_test.proposal')::uuid,'Mensaje tras revocación')$$,
  'P0001','CONSENT_REQUIRED','El retiro de autorización detiene mensajes nuevos');
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select count(*) from public.shared_profiles(current_setting('redvia_test.center')::uuid)),0::bigint,'Retirar el consentimiento elimina el acceso al perfil');
select is((select professional_name from public.proposal_contexts(array[current_setting('redvia_test.proposal')::uuid])),null,
  'El centro deja de ver el nombre en el contexto de la propuesta');
select is((select count(*) from public.agreements where proposal_id = current_setting('redvia_test.proposal')::uuid),1::bigint,
  'La revocación preserva los registros comerciales acordados');
select is((select professional_id from public.finance_report() where id=current_setting('redvia_test.month_id')::uuid),null,'Finanzas respeta la revocación de la presentación');

reset role;
select ok((select count(*) > 0 from private.notification_outbox q join public.notifications n on n.id = q.notification_id
  where n.recipient_id = '00000000-0000-4000-8000-000000000003'), 'La preferencia activa encola avisos');
select is((select count(*) from private.notification_outbox q join public.notifications n on n.id = q.notification_id
  where n.recipient_id = '00000000-0000-4000-8000-000000000001'),0::bigint, 'Sin preferencia no se encola correo');

set local role service_role;
select ok(public.queue_crm_reminders() >= 1, 'El proceso de servicio notifica recordatorios vencidos');
select is(public.queue_crm_reminders(),0,'El proceso no vuelve a encolar el mismo recordatorio');
select ok((select count(*) > 0 from public.claim_notification_emails('00000000-0000-4000-8000-000000000091', 20)
  where email = 'redvia-test-person@example.com'), 'El servicio reserva mensajes del destinatario autorizado');
select is((select count(*) from public.claim_notification_emails('00000000-0000-4000-8000-000000000092', 20)
  where email = 'redvia-test-person@example.com'),0::bigint, 'Una reserva activa evita que otro worker reclame el mismo mensaje');
reset role;

select lives_ok('set constraints all immediate', 'Las referencias de cada condición comercial son consistentes');
select * from finish();
rollback;
