begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
select id::uuid,email,now(),jsonb_build_object('display_name','Cuenta sintética','account_role','professional','terms_version','2026-12-08')
from (values
 ('17000000-0000-4000-8000-000000000001','adm-crm@example.test'),
 ('17000000-0000-4000-8000-000000000002','team-crm@example.test'),
 ('17000000-0000-4000-8000-000000000003','pro-crm@example.test')) f(id,email);
update public.profiles set role='admin' where id='17000000-0000-4000-8000-000000000001';

set local role anon;
select throws_ok($$select public.capture_web_interest('professional','Persona prueba','Persona prueba','Valparaíso','pro-crm@example.test','+56912345678',array['psiquiatria'],'Martes AM',true)$$,'42501',null,'Ingreso público únicamente a través de la acción validada');
select throws_ok($$select * from public.lead_enquiries$$,'42501',null,'Visitantes no leen contactos');
set local role service_role;
select throws_ok($$select public.capture_web_interest('professional','Persona prueba','Persona prueba','Valparaíso','pro-crm@example.test','+56912345678',array['psiquiatria'],'Martes AM',false)$$,'P0001','INVALID_INTAKE','Se requiere consentimiento');
select lives_ok($$select public.capture_web_interest('professional','Persona prueba','Persona prueba','Valparaíso','PRO-CRM@example.test','+56912345678',array['psiquiatria'],'Martes AM',true)$$,'Guarda un primer interés');
select lives_ok($$select public.capture_web_interest('professional','Persona prueba','Persona prueba','Valparaíso','pro-crm@example.test','+56912345678',array['psiquiatria'],'Martes AM',true)$$,'El reintento recibe la misma confirmación');
select lives_ok($$select public.capture_web_interest('professional','Persona prueba','Persona prueba','Valparaíso','pro-crm@example.test','+56912345678',array['psiquiatria'],'Jueves PM',true)$$,'Una disponibilidad distinta añade una consulta');
select is((select count(*) from public.lead_enquiries where email='pro-crm@example.test'),2::bigint,'Una consulta y un aviso por contenido distinto');
select is((select count(distinct record_id) from public.lead_enquiries where email='pro-crm@example.test'),1::bigint,'Una sola ficha para ambas consultas');

set local role authenticated;
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select throws_ok('select * from public.crm_directory()','42501','FORBIDDEN','El CRM exige MFA incluso a administradores');
select throws_ok('select * from public.commercial_directory()','42501','FORBIDDEN','El directorio exige segundo factor');
select throws_ok('select public.commercial_metrics()','42501','FORBIDDEN','Los indicadores exigen segundo factor');
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
do $$ begin
  perform set_config('redvia_test.contact',(select id::text from public.crm_directory(null,'pro-crm@example.test','prospect')),true);
  perform set_config('redvia_test.invite',public.invite_business_contact(p_record=>current_setting('redvia_test.contact')::uuid)::text,true);
  perform set_config('redvia_test.worker',public.invite_business_contact(p_email=>'team-crm@example.test',p_role=>'commercial')::text,true);
end $$;
select lives_ok($$select public.save_commercial_record(id,'negotiating',null,'Persona prueba','Correo','VS',specialties,'high',40000,10.25,updated_at)
  from public.commercial_directory(null,'pro-crm@example.test')$$,'Registra condiciones individuales');
select is((select fee_clp from public.commercial_directory('negotiating','pro-crm@example.test',null,'professional','VS','psiquiatria','high')),40000,'El directorio respeta los filtros combinados');
select throws_ok($$select public.save_commercial_record(id,'new',null,'Persona prueba','Correo','VS',specialties,'normal',null,null,'2020-01-01')
  from public.commercial_directory(null,'pro-crm@example.test')$$,'P0001','STALE_RECORD','Una edición anterior no puede borrar condiciones recientes');
select lives_ok($$select public.add_crm_activity(current_setting('redvia_test.contact')::uuid,'meeting','Reunión solicitada para evaluar el bloque',current_date)$$,'El prospecto conserva reuniones y próximas acciones');
select is((public.import_crm_prospects('[{"kind":"professional","name":"Contacto previo","email":"PRO-CRM@example.test","source":"Reunión","obtained_on":"2025-01-01"}]')->>'duplicates')::int,1,'La importación conserva fichas preexistentes');
select throws_ok($$select public.manage_staff_access('17000000-0000-4000-8000-000000000001','remove')$$,'42501','FORBIDDEN','Un administrador no revoca su propia cuenta');
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.accept_staff_invitation(current_setting('redvia_test.worker')::uuid)$$,'42501','FORBIDDEN','Solo acepta el correo confirmado invitado');
select is((select count(*) from public.lead_enquiries where email='pro-crm@example.test'),0::bigint,'El colaborador no puede leer el CRM');
select lives_ok($$select public.save_professional('Persona de prueba','VS','Valparaíso',array['telemedicina'],array['mar-am'],array['jornadas'],3::smallint,'',true,array['psiquiatria'])$$,'El especialista registra voluntariamente su perfil');
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select throws_ok($$select public.accept_staff_invitation(current_setting('redvia_test.worker')::uuid)$$,'42501','MFA_REQUIRED','Acceso interno requiere AAL2');
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select lives_ok($$select public.accept_staff_invitation(current_setting('redvia_test.worker')::uuid)$$,'El trabajador acepta su rol con MFA');
select is((select relationship from public.crm_directory(null,'pro-crm@example.test') where id=current_setting('redvia_test.contact')::uuid),'registered','Registro confirmado conserva el identificador original');
select is((select next_action from public.crm_directory(null,'pro-crm@example.test')),'Reunión solicitada para evaluar el bloque','Historial y acción siguiente sobreviven a la vinculación');
select ok((select accepted_at is not null from public.business_invitations where id=current_setting('redvia_test.invite')::uuid),'La invitación voluntaria queda vinculada');
select throws_ok($$select public.invite_business_contact(p_email=>'test@example.test',p_role=>'admin')$$,'42501','FORBIDDEN','Comercial no concede privilegios');
select throws_ok($$select public.export_business_data('crm')$$,'42501','FORBIDDEN','Exportación reservada a administración');
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
select is(jsonb_array_length(public.export_business_data('crm',p_search=>'pro-crm@example.test')),1,'Exportación filtrada al contacto solicitado');
select lives_ok($$select public.manage_staff_access('17000000-0000-4000-8000-000000000002','remove')$$,'Revocación por el administrador');
set local "request.jwt.claims"='{"sub":"17000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select throws_ok('select * from public.crm_directory()','42501','FORBIDDEN','El rol revocado pierde acceso con la sesión anterior');
select * from finish();
rollback;

