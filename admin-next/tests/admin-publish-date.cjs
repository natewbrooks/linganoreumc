const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  for(const [timezoneId,today,yesterday] of [['America/New_York','2026-12-02','2026-12-01'],['Pacific/Kiritimati','2026-12-03','2026-12-02']]) {
   const context=await browser.newContext({timezoneId});const page=await context.newPage();
   await page.clock.setFixedTime(new Date('2026-12-03T02:00:00Z'));
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());if(url.port!=='5000') return route.continue();
    let data=[];
    if(url.pathname==='/admin/auth/login') data={user:{id:1,username:'admin',role:'admin'}};
    else if(url.pathname.includes('/settings/')) data={};
    else if(url.pathname==='/sermons/1') data={id:1,title:'Grace',description:'Description',body:'<p>Transcript</p>',publishDate:'2026-10-18',videoURL:''};
    await route.fulfill({json:data});
   });
   await page.goto('http://localhost:3001/sermons/new');
   const field=page.getByLabel('Publish Date',{exact:true});await field.waitFor();
   assert.equal(await field.inputValue(),today);
   await page.getByRole('button',{name:'Yesterday',exact:true}).click();assert.equal(await field.inputValue(),yesterday);
   await page.getByRole('button',{name:'Today',exact:true}).click();assert.equal(await field.inputValue(),today);
   await page.getByRole('button',{name:'Choose date',exact:true}).click();await page.keyboard.press('Escape');
   await page.goto('http://localhost:3001/sermons/1');await field.waitFor();
   assert.equal(await field.inputValue(),'2026-10-18','Saved date is preserved');
   await page.getByRole('button',{name:'Today',exact:true}).click();assert.equal(await field.inputValue(),today);
   await page.getByRole('button',{name:'Undo form edit'}).click();assert.equal(await field.inputValue(),'2026-10-18');
   assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS: local-browser date defaults in two time zones, Today/Yesterday, calendar picker, saved-date preservation, and undo');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
