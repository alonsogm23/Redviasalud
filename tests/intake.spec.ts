import { otp } from "./support/otp"
import { expect, test, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"

test("captación anónima, persistencia, duplicados y aviso al equipo",async({page,request})=>{
  test.skip(process.env.REDVIA_TEST_SUPABASE!=="1","Requiere Supabase y Mailpit locales.")
  test.setTimeout(150000)
  const db=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!)
  if(db.protocol!=="http:"||!["localhost","127.0.0.1"].includes(db.hostname)||process.env.REDVIA_ENV!=="development") throw new Error("Se requiere una base local")
  const service=createClient(db.href,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false}})
  const tag=crypto.randomUUID().slice(0,8)
  const emails=["centro-"+tag+"@example.test","especialista-"+tag+"@example.test"]
  const anonymous=createClient(db.href,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}})
  const confirmations:string[]=[]
  const password = "PruebasRedvia-Local241!"
  const email = "equipo-"+tag+"@example.com"
  const account = await service.auth.admin.createUser({ email, password, email_confirm: true,
    user_metadata: { account_role: "admin", display_name: "Equipo Prueba", terms_version: "2026-12-08" } })
  expect(account.error).toBeNull()
  const adminId = account.data.user!.id
  const promoted = await service.from("profiles").update({ role: "admin" }).eq("id", adminId).select("id").single()
  expect(promoted.error).toBeNull()
  await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js*",route=>route.fulfill({contentType:"application/javascript",body:
    "window.turnstile={render(el){const f=document.createElement('input');f.type='hidden';f.name='cf-turnstile-response';f.value='synthetic-widget-token';el.append(f);return 'test';},remove(){},reset(){}};"}))
  async function fill(target:Page,center:boolean){
    await target.goto("/interes/"+(center?"centro":"especialista"))
    await target.getByLabel(center?"Nombre institucional":"Nombre completo",{exact:true}).fill((center?"Centro sintético ":"Especialista sintético ")+tag)
    if(center) await target.getByLabel("Persona de contacto").fill("Contacto Sintético")
    else await target.getByLabel("Disponibilidad aproximada para telemedicina").fill("Martes AM y jueves PM")
    await target.getByLabel(center?"Comuna del centro":"Ubicación (comuna o ciudad)").fill(center?"Valparaíso":"Concepción")
    await target.getByLabel("Correo electrónico",{exact:true}).fill(emails[center?0:1])
    await target.getByLabel("Teléfono de contacto").fill("9 1234 5678")
    await target.getByRole("combobox",{name:"Región",exact:true}).selectOption(center?"VS":"BI")
    await target.locator('select[name="specialties"]').selectOption("psiquiatria")
    await expect(target.locator('[name="cf-turnstile-response"]')).toHaveValue("synthetic-widget-token")
    await expect(target.locator("input[type=password]")).toHaveCount(0)
  }
  for(const [index,center] of [true,false,true].entries()){
    await fill(page,center)
    const send=page.getByRole("button",{name:"Enviar mi interés"})
    const consent=page.getByRole("checkbox",{name:/Autorizo/})
    await send.click()
    await expect(consent).toBeFocused()
    await consent.check()
    if(index===0){
      const token=page.locator('[name="cf-turnstile-response"]')
      await token.evaluate((e:HTMLInputElement)=>e.value="invalid-test-token")
      await send.click()
      await expect(page.locator("main").getByRole("alert")).toContainText("verificación")
      await expect(page.getByLabel("Nombre institucional")).toHaveValue("Centro sintético "+tag)
      const pending=await service.from("lead_enquiries").select("id",{count:"exact",head:true}).eq("email",emails[0])
      expect(pending.count).toBe(0)
      await token.evaluate((e:HTMLInputElement)=>e.value="synthetic-widget-token")
    }
    await send.click()
    await expect(page.getByRole("heading",{name:"Solicitud recibida"})).toBeFocused()
  }
  const leads=await service.from("lead_enquiries").select("*").in("email",emails)
  expect(leads.error).toBeNull()
  expect(leads.data).toHaveLength(2)
  for(const row of leads.data!){
    expect(row.region).toBe(row.kind==="center"?"VS":"BI")
    expect(row.consent_version).toBeTruthy()
    expect(row.phone).toBe("+56912345678")
    expect(row.specialties).toEqual(["psiquiatria"])
    const crm=await service.from("crm_records").select("id,stage,prospect_type").eq("id",row.record_id).single()
    expect(crm.data).toMatchObject({stage:"new",prospect_type:row.kind})
    confirmations.push(row.record_id)
  }
  const outside=await anonymous.from("lead_enquiries").select("id").in("email",emails)
  expect(outside.data ?? []).toHaveLength(0)
  await expect.poll(async()=>{
    const result=await request.get("/api/cron/notificaciones",{headers:{Authorization:"Bearer synthetic-local-cron"},timeout:60000})
    expect(result.status()).toBe(200)
    const sent=await service.from("lead_enquiries").select("id",{count:"exact",head:true}).in("email",emails).not("sent_at","is",null)
    return sent.count
  },{timeout:80000,intervals:[300]}).toBe(2)
  const inbox=await (await request.get("http://127.0.0.1:54324/api/v1/search?query=to%3Aequipo-redvia%40example.test&limit=100")).json() as {messages:{ID:string}[]}
  const mail=await Promise.all(inbox.messages.map(async m=>(await (await request.get("http://127.0.0.1:54324/api/v1/message/"+m.ID)).json()).Text as string))
  for(const id of confirmations) expect(mail.filter(copy=>copy.includes("/portal/crm/"+id))).toHaveLength(1)

  await page.goto("/contacto")
  const message = "Solicitud de información comercial " + tag
  await page.getByLabel("Nombre", { exact: true }).fill("Contacto de prueba")
  await page.getByLabel("Correo electrónico", { exact: true }).fill("contacto-"+tag+"@example.com")
  await page.getByRole("combobox", { name: "Motivo" }).selectOption("other")
  await page.getByRole("textbox", { name: "Mensaje" }).fill(message)
  await page.getByRole("checkbox").check()
  await expect(page.locator('[name="cf-turnstile-response"]')).toHaveValue("synthetic-widget-token")
  await page.getByRole("button", { name: "Enviar mensaje" }).click()
  await expect(page.getByText(/Recibimos tu mensaje/)).toBeVisible()
  const notices = await service.from("notifications").select("kind").eq("recipient_id",adminId)
  expect(notices.data?.map(n => n.kind)).toEqual(expect.arrayContaining(["contact_received","web_interest_received"]))
  expect((await anonymous.rpc("commercial_metrics")).error).toBeTruthy()

  await page.goto("/ingresar")
  await page.getByLabel("Correo electrónico", { exact: true }).fill(email)
  await page.getByLabel("Contraseña", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Ingresar", exact: true }).click()
  await expect(page).toHaveURL(/\/seguridad$/)
  await page.getByRole("button", { name: "Configurar autenticador" }).click()
  const setup = page.getByRole("status")
  await expect(setup).toBeVisible()
  await page.getByLabel("Código de autenticación").fill(otp((await setup.innerText()).trim()))
  await page.getByRole("button", { name: "Verificar código" }).click()
  await expect(page.getByRole("heading", {name:"Resumen comercial"})).toBeVisible()
  for (const id of confirmations) await expect(page.locator('a[href="/portal/crm/'+id+'"]')).toBeVisible()
  await page.goto("/portal/contactos")
  await expect(page.getByText(message, { exact:true })).toBeVisible()
  await page.goto("/portal/crm?buscar="+tag)
  for (const id of confirmations) await expect(page.locator('a[href="/portal/crm/'+id+'"]')).toBeVisible()
  await page.getByRole("link",{name:new RegExp("Centro sintético "+tag)}).click()
  await expect(page.getByRole("combobox",{name:"Región",exact:true})).toHaveValue("VS")
  await page.getByRole("combobox",{name:"Etapa",exact:true}).selectOption("negotiating")
  await page.getByRole("combobox",{name:"Prioridad",exact:true}).selectOption("high")
  await page.getByLabel("Arancel por consulta (CLP)").fill("45000")
  await page.getByLabel("Comisión Redvia (%)").fill("12.5")
  await page.getByRole("button",{name:"Guardar ficha comercial"}).click()
  await expect(page.getByText("Cambios guardados.")).toBeVisible()
  await page.reload()
  await expect(page.getByLabel("Comisión Redvia (%)")).toHaveValue("12.5")
  await expect(page.getByLabel("Arancel por consulta (CLP)")).toHaveValue("45000")
  await page.getByRole("combobox", { name: "Tipo de actividad" }).selectOption("reminder")
  await page.getByLabel("Detalle",{exact:true}).fill("Revisar condiciones "+tag)
  await page.locator('[name="due"]').fill("2035-02-14")
  await page.getByRole("button",{name:"Guardar actividad"}).click()
  await expect(page.getByText("Cambios guardados.")).toBeVisible()
  await page.goto("/portal/crm?region=VS&especialidad=psiquiatria&prioridad=high&estado=negotiating&buscar="+tag)
  await expect(page.getByRole("link",{name:new RegExp("Centro sintético "+tag)})).toContainText("Revisar condiciones "+tag)
  await expect(page.getByRole("link",{name:new RegExp("Especialista sintético "+tag)})).toHaveCount(0)
})
