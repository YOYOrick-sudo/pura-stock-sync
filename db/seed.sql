INSERT INTO auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new)
VALUES('00000000-0000-0000-0000-000000000000','71111111-1111-4111-8111-111111111111','authenticated','authenticated','keuken-test@example.com',extensions.crypt(gen_random_uuid()::text,extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{"full_name":"Keuken voorbeeld"}',now(),now(),'','','',''),
('00000000-0000-0000-0000-000000000000','71111111-1111-4111-8111-111111111112','authenticated','authenticated','west-test@example.com',extensions.crypt(gen_random_uuid()::text,extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{"full_name":"West voorbeeld"}',now(),now(),'','','','') ON CONFLICT(id) DO NOTHING;
INSERT INTO auth.identities(id,user_id,provider,provider_id,identity_data,created_at,updated_at)
VALUES('71111111-1111-4111-8111-111111111121','71111111-1111-4111-8111-111111111111','email','71111111-1111-4111-8111-111111111111','{"sub":"71111111-1111-4111-8111-111111111111","email":"keuken-test@example.com"}',now(),now()),
('71111111-1111-4111-8111-111111111122','71111111-1111-4111-8111-111111111112','email','71111111-1111-4111-8111-111111111112','{"sub":"71111111-1111-4111-8111-111111111112","email":"west-test@example.com"}',now(),now()) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.user_roles(user_id,role,location,is_active) VALUES ('71111111-1111-4111-8111-111111111111','manager','Midsland',true),('71111111-1111-4111-8111-111111111112','manager','West',true) ON CONFLICT(user_id,role,location) DO NOTHING;
INSERT INTO public.recipes(id,name,category,location,type,description,bereiding,created_by)
VALUES('72222222-2222-4222-8222-222222222222','TEST Uluwatu dressing','Sauzen & dressings','Midsland','halffabricaat','MEP voor de koude kant. Geen noten toevoegen.',E'• Meng 250 ml kokosmelk met 20 g tahini.\n• Koel binnen 2 uur terug tot 7 °C.\n• Niet buiten de koeling bewaren.','71111111-1111-4111-8111-111111111111') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.recipe_steps(id,recipe_id,step_number,instruction,duration_minutes)
VALUES('72222222-2222-4222-8222-222222222223','72222222-2222-4222-8222-222222222222',1,'Controleer FIFO en THT; niet gebruiken bij twijfel.',5) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid,deadline,recept_id)
VALUES('73333333-3333-4333-8333-333333333331','Midsland','TEST Dressing voorbereiden',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'MEP koud',E'• ½ GN 1/4: niet zonder koeling laten staan.\n• Controleer THT/FIFO om 14:30; geen noten toevoegen.\n• Bij twijfel: chef vragen. XQZ blijft onduidelijk.',0.5,'GN 1/4','14:30','72222222-2222-4222-8222-222222222222'),
('73333333-3333-4333-8333-333333333332','Midsland','TEST Preparar salsa',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'MEP frío',E'• Enfriar 2 kg hasta 7 °C en 2 horas.\n• No añadir frutos secos; conservar en frío.\n• Revisar FIFO/THT antes de 15:00.',2,'GN 1/3','15:00',null) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_planning(id,location,date,titel,handeling,notes,quantity)
VALUES('74444444-4444-4444-8444-444444444441','Midsland',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'TEST Groenten snijden','Snijwerk','Geen noten toevoegen; 2 kg voor 16:00.',2) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.handover_memos(id,location,afdeling,message,created_by)
VALUES('75555555-5555-4555-8555-555555555551','Midsland','keuken',E'• TEST Keuken: ½ GN 1/4 dressing staat in de koeling.\n• Om 14:30 THT/FIFO controleren, geen noten toevoegen.\n• Niet opnieuw verwarmen; XQZ eerst navragen.','71111111-1111-4111-8111-111111111111'),
('75555555-5555-4555-8555-555555555552','Midsland','bediening','TEST Bediening: terras controleren.','71111111-1111-4111-8111-111111111111') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.foh_tasks(id,location,title,due_date,phase,department,category,sort_order)
VALUES('76666666-6666-4666-8666-666666666661','Midsland','TEST Keuken openen',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'open','keuken','Deel 1',10),
('76666666-6666-4666-8666-666666666662','Midsland','TEST Keuken tussen',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'tussen','keuken','Binnen',10),
('76666666-6666-4666-8666-666666666663','Midsland','TEST Keuken sluiten',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'sluit','keuken','BAR',10),
('76666666-6666-4666-8666-666666666664','Midsland','TEST Verborgen keukenborrel',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'borrel','keuken','Borrel',10),
('76666666-6666-4666-8666-666666666665','Midsland','TEST Verborgen keukenperiodiek',(now() AT TIME ZONE 'Europe/Amsterdam')::date,null,'keuken','Algemeen',10),
('76666666-6666-4666-8666-666666666666','Midsland','TEST Bediening borrel',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'borrel','voorkant','Borrel',10),
('76666666-6666-4666-8666-666666666667','West','TEST West openen',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'open','bediening','Algemeen',10) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.recept_ingredienten(id,recept_id,naam,hoeveelheid,eenheid,sort_order)
VALUES('72222222-2222-4222-8222-222222222224','72222222-2222-4222-8222-222222222222','kokosmelk',250,'ml',1),
('72222222-2222-4222-8222-222222222225','72222222-2222-4222-8222-222222222222','tahini',20,'g',2) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid)
VALUES('73333333-3333-4333-8333-333333333333','Midsland','TEST Tomatensaus',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'MEP koud',E'• THT/FIFO ctrl: 2 kg in koelng bewaren op 7 °C.\n• Niet opwarmen; geen noten toevoegen.\n• ½ GN 1/4 voor de koude kant; XQZ eerst navragen.',0.5,'GN 1/4') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid)
VALUES('73333333-3333-4333-8333-333333333334','Midsland','TEST Mise-en-place',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'Voorbereiden',E'• Snijd 2 ui en voeg 250 ml melk toe.\n• Koel binnen 2 uur tot 7 °C.\n• Géén pinda toevoegen. Niet opwarmen.\n• XQZ: vraag de chef; geen allergievrijgarantie.',2,'stuks') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.halffabricaat_methodes(id,recept_id,type,visuele_eenheid,output_hoeveelheid,output_eenheid,instructie)
VALUES('72222222-2222-4222-8222-222222222226','72222222-2222-4222-8222-222222222222','Bereiden','bak',1,'bak',E'• Meng 250 ml melk met 1 ui.\n• Géén pinda toevoegen. Koel binnen 2 uur tot 7 °C.') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid,recept_id,methode_id)
VALUES('73333333-3333-4333-8333-333333333335','Midsland','TEST Methode',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'Voorbereiden','Geen pinda toevoegen.',1,'bak','72222222-2222-4222-8222-222222222222','72222222-2222-4222-8222-222222222226') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_planning(id,location,date,titel,handeling,notes,quantity,recipe_id)
VALUES('74444444-4444-4444-8444-444444444442','Midsland',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'TEST Receptplanning','Voorbereiden','Géén pinda toevoegen. Koel 2 uur.',1,'72222222-2222-4222-8222-222222222222') ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid)
SELECT ('73333333-3333-4333-8333-'||lpad((500+i)::text,12,'0'))::uuid,'Midsland','TEST Herhaalde MEP',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'Voorbereiden','Géén pinda toevoegen. Koel 2 uur.',i,'stuks' FROM generate_series(1,33) i ON CONFLICT(id) DO NOTHING;

INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid,deadline,prioriteit)
VALUES('73333333-3333-4333-8333-333333333390','West','TEST West taakdetail',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'Voorbereiden','Controleer 2 bakken; geen pinda toevoegen.',2,'bak','14:30',1),
('73333333-3333-4333-8333-333333333391','Midsland','TEST Taakdetail',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'Voorbereiden','Snijd 2 ui. Géén pinda toevoegen.',0.5,'GN 1/4','14:30',1) ON CONFLICT(id) DO NOTHING;
INSERT INTO public.mep_taken(id,vestiging,titel,taak_datum,handeling,notitie,doel_aantal,doel_eenheid,recept_id,methode_id,prioriteit,volgorde)
VALUES('73333333-3333-4333-8333-333333333392','Midsland','TEST Week recept',(now() AT TIME ZONE 'Europe/Amsterdam')::date,'Voorbereiden','Geen pinda toevoegen.',1,'bak','72222222-2222-4222-8222-222222222222','72222222-2222-4222-8222-222222222226',1,-20) ON CONFLICT(id) DO NOTHING;
