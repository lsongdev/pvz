import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'**/*.spec.js',workers:1,retries:0,
  reporter:[['list'],['html',{open:'never'}]],
  use:{baseURL:'http://127.0.0.1:8000',browserName:'chromium',headless:true,
    launchOptions:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']},
    screenshot:'only-on-failure',trace:'retain-on-failure'},
  projects:[{name:'desktop',use:{viewport:{width:1280,height:800}}},
    {name:'mobile',use:{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true}},
    {name:'mobile-landscape',use:{viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true}}],
  webServer:{command:'python3 -m http.server 8000 --bind 127.0.0.1',url:'http://127.0.0.1:8000',reuseExistingServer:!process.env.CI}
});
