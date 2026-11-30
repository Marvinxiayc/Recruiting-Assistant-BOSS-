"use strict";

const { connect, startListCapture } = require("boss-automation");

async function main() {
  const session = await connect({
    host: "127.0.0.1",
    port: "9222",
    targetId: "C177BD1BB37AA71AE029F07FA65B596A"
  });

  let capture;

  try {
    capture = await startListCapture(session, { maxEntries: 20 });
    const marker = capture.mark();

    console.log("监听已启动，请在30秒内刷新BOSS推荐页面。");

    await new Promise(resolve => setTimeout(resolve, 30000));

    const entries = await capture.read({
      after: marker,
      timeoutMs: 5000
    });

    console.log("捕获列表请求数量：", entries.length);

    for (const entry of entries) {
      const list = entry.payload.geekList || entry.payload.geeks || [];

      console.log(JSON.stringify({
        url: new URL(entry.request.url).pathname,
        candidateCount: list.length,
        firstRecordFields: Object.keys(list[0] || {})
      }, null, 2));
    }
  } finally {
    await capture?.close();
    await session.close();
  }
}

main().catch(error => {
  console.error("运行失败：", error.code || error.message);
  process.exitCode = 1;
});
