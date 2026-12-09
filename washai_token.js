/**
 * 书海阁 (book.washai.net) X-Browser-Token 自动捕获与注入
 */
const STORE_KEY = "washai_novel_browser_token";
const TIME_KEY = "washai_novel_browser_token_ts";

let headers = $request.headers || {};
// 兼容大小写请求头
let reqToken = headers["X-Browser-Token"] || headers["x-browser-token"] || "";

// 1. 尝试从 Cookie 中兜底提取 novel_browser_token
if (!reqToken) {
  let cookie = headers["Cookie"] || headers["cookie"] || "";
  let m = cookie.match(/novel_browser_token=([^;]+)/);
  if (m && m[1]) {
    reqToken = m[1].trim();
  }
}

if (reqToken) {
  // 2. 捕获到浏览器携带的有效 Token，写入持久化存储
  let oldToken = $persistentStore.read(STORE_KEY);
  if (oldToken !== reqToken) {
    $persistentStore.write(reqToken, STORE_KEY);
    $persistentStore.write(String(Date.now()), TIME_KEY);
    console.log("[书海阁] 已捕获并更新 X-Browser-Token: " + reqToken.slice(0, 12) + "...");
  }
  $done({});
} else {
  // 3. 阅读器发起的无 Token 请求，从缓存读取并注入
  let savedToken = $persistentStore.read(STORE_KEY);
  if (!savedToken) {
    console.log("[书海阁] 暂无缓存 Token，请先用 Safari 打开任意一章触发捕获");
    $done({});
  } else {
    headers["X-Browser-Token"] = savedToken;
    headers["X-Requested-With"] = "XMLHttpRequest";
    headers["Referer"] = headers["Referer"] || "https://book.washai.net/";

    let existCookie = headers["Cookie"] || headers["cookie"] || "";
    if (existCookie) {
      if (/novel_browser_token=/.test(existCookie)) {
        headers["Cookie"] = existCookie.replace(/novel_browser_token=[^;]+/, "novel_browser_token=" + savedToken);
      } else {
        headers["Cookie"] = existCookie + "; novel_browser_token=" + savedToken;
      }
    } else {
      headers["Cookie"] = "novel_browser_token=" + savedToken;
    }

    $done({ headers: headers });
  }
}
