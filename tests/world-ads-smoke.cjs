const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({viewport:{width,height:844}});
      const errors=[];let loads=0;let unexpected=[];
      page.on('pageerror', e=>errors.push(e.message));
      await page.route('**/*', async route=>{
        const u=new URL(route.request().url());
        if(u.hostname==='world.hampemtarutaru.com'||u.hostname==='preview.pages.dev'){
          if(u.pathname==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('index.html','utf8')});
          if(u.pathname==='/privacy.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('privacy.html','utf8')});
          return route.fulfill({status:404,body:''});
        }
        if(u.hostname==='pagead2.googlesyndication.com'&&u.pathname.endsWith('/adsbygoogle.js')){
          loads++;return route.fulfill({contentType:'application/javascript',body:"document.querySelector('.adsbygoogle').style.height='120px'; window.__mockAdLoaded=true;"});
        }
        unexpected.push(u.origin+u.pathname);return route.abort();
      });
      await page.goto('https://world.hampemtarutaru.com/');
      await page.waitForFunction(()=>window.__mockAdLoaded===true);
      assert.equal(await page.locator('#world-ad ins').count(),1);
      assert.equal(await page.locator('#world-ad ins').getAttribute('data-ad-slot'),'8988018865');
      assert.equal(await page.evaluate(()=>window.adsbygoogle.length),1);
      assert.equal(await page.locator('#world-ad').isVisible(),true);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.locator('#world-ad').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.getElementById('float-nav').hidden);
      await page.evaluate(()=>location.hash='onigiri');
      await page.locator('article h2').waitFor();
      assert.match(await page.locator('article h2').innerText(),/おにぎり/);
      assert.equal(await page.locator('#world-ad ins').count(),1);
      assert.equal(loads,1);
      await page.locator('#search').fill('おにぎり');
      await page.waitForFunction(()=>location.hash==='#index'&&document.getElementById('world-ad').hidden);
      assert.equal(await page.locator('#world-ad ins').count(),0);
      await page.evaluate(()=>location.hash='seeds');
      await page.waitForFunction(()=>document.getElementById('world-ad').hidden);
      await page.evaluate(()=>location.hash='baseball-pillar');
      await page.getByRole('heading',{name:'プロ野球を支える世界',exact:true}).waitFor();
      assert.equal(await page.locator('#world-ad').isVisible(),false);
      await page.evaluate(()=>location.hash='nora-archive');
      await page.getByRole('heading',{name:'野良なるほどからの採集',exact:true}).waitFor();
      assert.equal(await page.locator('#world-ad').isVisible(),false);
      assert.equal(loads,1);
      await page.evaluate(()=>location.hash='missing-test-id');
      await page.getByText('項目が見つかりません。').waitFor();
      assert.equal(await page.locator('#world-ad').isVisible(),false);
      await page.evaluate(()=>location.hash='home');
      await page.locator('.home-intro').waitFor();
      assert.equal(await page.locator('#world-ad ins').count(),0);
      assert.equal(loads,1);
      await page.goto('https://world.hampemtarutaru.com/#onigiri');
      await page.reload();
      await page.waitForFunction(()=>window.__mockAdLoaded===true);
      assert.equal(await page.locator('#world-ad ins').count(),1);
      await page.goto('https://world.hampemtarutaru.com/privacy.html');
      await page.getByRole('heading',{name:'プライバシー・広告について'}).waitFor();
      assert.equal(await page.locator('ins.adsbygoogle').count(),0);
      await page.goto('https://preview.pages.dev/');
      await page.locator('.home-intro').waitFor();
      assert.equal(await page.locator('#world-ad').isVisible(),false);
      await page.goto('https://world.hampemtarutaru.com/#index');
      await page.reload();
      assert.equal(await page.locator('#world-ad').isVisible(),false);
      for(const id of ['baseball-pillar','nora-archive','entrances','seeds']){
        const before=loads;
        await page.goto('https://world.hampemtarutaru.com/#'+id);
        await page.reload();
        assert.equal(await page.locator('#world-ad').isVisible(),false);
        assert.equal(loads,before);
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(unexpected,[]);
      console.log('PASS',width,'px: navigation, one mock ad, suppressed routes, privacy, layout, no external requests');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
