"use strict";

const fs = require("node:fs");
const {
  connect,
  startListCapture,
  parseGeek,
  getCandidateDetail
} = require("boss-automation");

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

    const rawList = entries.flatMap(entry =>
      entry.payload.geekList || entry.payload.geeks || []
    );

    if (!rawList.length) {
      throw new Error("没有获取到候选人列表");
    }

    console.log("获取到候选人数量：", rawList.length);

    const candidate = parseGeek(rawList[0], 0);

    console.log("开始获取第一位候选人的完整简历...");

    const result = await getCandidateDetail(session, candidate, {
      method: "api",
      timeoutMs: 10000,
      intervalMs: 250
    });

    console.log("详情获取状态：", result.detail?.status);
    console.log("失败原因：", result.detail?.reason || "无");

    if (result.detail?.status === "collected") {
      fs.writeFileSync(
        "first-candidate-detail.json",
        JSON.stringify(result, null, 2),
        "utf8"
      );

      console.log("完整简历已保存：first-candidate-detail.json");
      console.log("工作经历：", result.profile?.workHistory?.length || 0);
      console.log("教育经历：", result.profile?.education?.length || 0);
      console.log("项目经历：", result.profile?.projects?.length || 0);
      console.log("简历文本长度：", result.resumeText?.length || 0);
    }
  } finally {
    await capture?.close();
    await session.close();
  }
}

main().catch(error => {
  console.error("执行失败：", error.code || error.message);
  process.exitCode = 1;
});
