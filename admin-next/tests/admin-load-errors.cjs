const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
 for(const failedPath of ['/events/times/11','/media/images/events/1']) {
 const page=await browser.newPage();
 await page.route('http://localhost:5000/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path===failedPath)return route.fulfill({status:500,json:{error:'Unavailable'}});
  let data=[];
  if(path==='/admin/auth/login')data={user:{id:1,username:'admin',role:'admin'}};
  else if(path.startsWith('/settings/'))data={};
  else if(path==='/events/1')data={id:1,title:'Existing event',description:'Keep existing data'};
  else if(path==='/events/dates/1')data=[{id:11,eventID:1,date:'2026-12-06'}];
  await route.fulfill({json:data});
 });
 await page.goto('http://localhost:3001/events/1');
 await page.getByText('Error: Request failed with status code 500',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Update Event',exact:true}).count(),0,'Cannot save incomplete data');
 await page.close();
 }
 console.log('PASS: failed schedule/image loads block editing rather than replacing saved data with empty values');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
