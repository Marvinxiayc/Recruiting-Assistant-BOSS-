"use strict";

const fs = require("node:fs");
const { connect, startListCapture, parseGeek } = require("boss-automation");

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

    console.log("开始监听，请在30秒内刷新BOSS推荐页面。");

    await new Promise(resolve => setTimeout(resolve, 30000));

    const entries = await capture.read({ after: marker, timeoutMs: 5000 });

    const rawList = entries.flatMap(entry =>
      entry.payload.geekList || entry.payload.geeks || []
    );

    const candidates = rawList.map((raw, i) => parseGeek(raw, i));

    const result = candidates.map(c => ({
      姓名: c.name || "",
      学历: c.degree || "",
      工作年限: c.exp || "",
      期望职位: c.expectPosition || "",
      期望城市: c.expectLocation || "",
      当前经历: (c.profile?.workHistory || [])
        .map(w => [w.company, w.role, w.period].filter(Boolean).join(" / "))
        .join("；"),
      教育经历: (c.profile?.education || [])
        .map(e => [e.school, e.major, e.degree].filter(Boolean).join(" / "))
        .join("；")
    }));

    fs.writeFileSync(
      "candidates-preview.json",
      JSON.stringify(result, null, 2),
      "utf8"
    );

    console.log("成功整理候选人数：", result.length);
    console.log("结果已保存到 candidates-preview.json");
    console.log(JSON.stringify(result.slice(0, 3), null, 2));

  } finally {
    await capture?.close();
    await session.close();
  }
}

main().catch(error => {
  console.error("执行失败：", error.code || error.message);
  process.exitCode = 1;
});
