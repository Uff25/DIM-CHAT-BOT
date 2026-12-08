
module.exports = {
  config: {
    name: "fbkick",
    version: "13.0.2",
    author: "ARIYAN SABBIR",
    countDown: 5,
    role: 2,
    shortDescription: "Premium FB User Cleaner",
    longDescription: "Group member profile cleaner",
    category: "box chat",
    guide: "{pn}"
  },

  onStart: async function ({ api, event }) {
    const { threadID, messageID, senderID } = event;

    try {
      // ADMIN CHECK
      const botAdmins = (global.config?.ADMINBOT || []).map(String);

      if (!botAdmins.includes(String(senderID))) {
        return api.sendMessage(
`╔━━❖ ❌ ACCESS DENIED ❖━━╗
┃
┃ শুধুমাত্র BOT ADMIN
┃ এই কমান্ড ব্যবহার করতে পারবে।
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
          threadID,
          messageID
        );
      }

      // THREAD INFO
      const threadInfo = await api.getThreadInfo(threadID);

      if (!threadInfo || !Array.isArray(threadInfo.userInfo)) {
        return api.sendMessage(
          "❌ Group information পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      const botID = String(api.getCurrentUserID());

      // ADMIN ID CONVERSION
      const adminIDList = (threadInfo.adminIDs || []).map(a =>
        String(typeof a === "string" ? a : a.id)
      );

      // DETECT USERS (Original Logic)
      const badUsers = threadInfo.userInfo.filter(user => {
        if (!user || !user.id) return false;

        const userID = String(user.id);

        if (userID === String(senderID)) return false;
        if (userID === botID) return false;
        if (adminIDList.includes(userID)) return false;

        const noGender =
          user.gender === undefined ||
          user.gender === null;

        const noThumb =
          !user.thumbSrc ||
          user.thumbSrc.includes("defaultUser");

        const noName =
          !user.name ||
          user.name.trim() === "";

        return noGender || (noThumb && noName);
      });

      // BOT ADMIN CHECK
      const botAdmin = adminIDList.includes(botID);

      // NO BAD USER
      if (badUsers.length === 0) {
        return api.sendMessage(
`╔━━❖ ✅ GROUP CLEAN ❖━━╗
┃
┃ গ্রুপে কোনো নষ্ট আইডি পাওয়া যায়নি 🌸
┃ গ্রুপ সম্পূর্ণ পরিষ্কার আছে।
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
          threadID,
          messageID
        );
      }

      // BOT ADMIN REQUIRED
      if (!botAdmin) {
        return api.sendMessage(
`╔━━❖ 🔍 SCAN COMPLETE ❖━━╗
┃
┃ মোট ${badUsers.length} জন Review Candidate পাওয়া গেছে।
┃
┣━━━━━━━━━━━━━━━━━━
┃ ⚠️ আমাকে গ্রুপে Admin বানান।
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
          threadID,
          messageID
        );
      }

      // SCAN RESULT
      await api.sendMessage(
`╔━━❖ 🔍 SCAN COMPLETE ❖━━╗
┃
┃ মোট Candidate: ${badUsers.length} জন
┃
┣━━━━━━━━━━━━━━━━━━
┃ ⏳ ১০ সেকেন্ড পর প্রক্রিয়া শুরু হবে...
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
        threadID,
        messageID
      );

      await new Promise(resolve => setTimeout(resolve, 10000));

      await api.sendMessage(
`╔━━❖ 🇧🇩 FB CLEANER ❖━━╗
┃
┃ 👥 Candidate: ${badUsers.length} জন
┃ ⚡ প্রক্রিয়া শুরু হচ্ছে...
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
        threadID
      );

      let success = 0;
      let failed = 0;
      const failedList = [];

      for (const user of badUsers) {
        try {
          await api.removeUserFromGroup(
            String(user.id),
            threadID
          );
          success++;
        } catch (err) {
          failed++;
          failedList.push(user.name || user.id);

          console.error(
            `FBKICK failed [${user.id}]:`,
            err
          );
        }

        await new Promise(resolve => setTimeout(resolve, 1500));
      }

      const failedNames = failedList.length > 0
        ? `┃\n┃ ⚠️ Failed:\n${failedList.slice(0, 10).map(name => `┃ • ${name}`).join("\n")}\n`
        : "";

      return api.sendMessage(
`╔━━❖ ✅ KICK COMPLETE ❖━━╗
┃
┣━━━━━━━━━━━━━━━━━━
┃ 👥 মোট Candidate : ${badUsers.length}
┃ ✅ সফল           : ${success}
┃ ❌ ব্যর্থ         : ${failed}
┃
${failedNames}┣━━━━━━━━━━━━━━━━━━
┃ 🛡️ ARIYAN SECURITY SYSTEM
┃
╚━━❖ POWERED BY ARIYAN SABBIR ❖━━╝`,
        threadID,
        messageID
      );

    } catch (error) {
      console.error("[FBKICK ERROR]", error);

      return api.sendMessage(
`❌ FBKICK চালাতে সমস্যা হয়েছে।

Error: ${error.message || "Unknown error"}

𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐛𝐲 𝐀𝐑𝐈𝐘𝐀𝐍 𝐒𝐀𝐁𝐁𝐈𝐑`,
        threadID,
        messageID
      );
    }
  }
};
