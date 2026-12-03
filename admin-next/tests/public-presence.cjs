const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  const admin=await browser.newPage();
  await admin.goto('http://localhost:3001/login');
  await admin.getByPlaceholder('Username').fill('admin');
  await admin.getByPlaceholder('Password',{exact:true}).fill('123456789');
  await admin.getByRole('button',{name:'Submit',exact:true}).click();
  const status=admin.getByRole('status').filter({hasText:'Public site:'});
  await status.filter({hasText:'0 online'}).waitFor();
  const publicContext=()=>browser.newContext();
  const visitors=await publicContext();
  const one=await visitors.newPage();
  await one.goto('http://localhost:3002');
  await status.filter({hasText:'1 online'}).waitFor();
  const two=await visitors.newPage();
  await two.goto('http://localhost:3002');
  await status.filter({hasText:'1 online'}).waitFor();
  assert.equal(await one.evaluate(()=>localStorage.getItem('linganore-visitor')),await two.evaluate(()=>localStorage.getItem('linganore-visitor')));
  const separate=await publicContext();
  const three=await separate.newPage();
  await three.goto('http://localhost:3002');
  await status.filter({hasText:'2 online'}).waitFor();
  assert.equal((await three.request.get('http://localhost:5000/admin/presence')).status(),401);
  for(const page of [one,two,three]) await page.evaluate(()=>{
   Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
   document.dispatchEvent(new Event('visibilitychange'));
  });
  await status.filter({hasText:'0 online'}).waitFor();
  await visitors.close(); await separate.close();
  console.log('PASS: real public visitors -> live admin count, browser deduplication, visibility leave, authenticated stream');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
