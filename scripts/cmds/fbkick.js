
module.exports = {
  config: {
    name: "fbkick",
    version: "13.0.3",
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
      // BOT ADMIN CHECK - GOATBOT V2
      const botAdmins = [
        ...(Array.isArray(global.GoatBot?.config?.adminBot)
          ? global.GoatBot.config.adminBot
          : []),

        ...(Array.isArray(global.config?.ADMINBOT)
          ? global.config.ADMINBOT
          : []),

        ...(Array.isArray(global.config?.adminBot)
          ? global.config.adminBot
          : [])
      ].map(String);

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

      // GROUP INFORMATION
      const threadInfo = await api.getThreadInfo(threadID);

      if (!threadInfo || !Array.isArray(threadInfo.userInfo)) {
        return api.sendMessage(
          "❌ Group information পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      const botID = String(api.getCurrentUserID());

      const adminIDList = (threadInfo.adminIDs || []).map(a =>
        String(typeof a === "string" ? a : a.id)
      );

      // DETECT REVIEW CANDIDATES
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

      // CHECK BOT GROUP ADMIN
      const botAdmin = adminIDList.includes(botID);

      if (badUsers.length === 0) {
        return api.sendMessage(
`╔━━❖ ✅ GROUP CLEAN ❖━━╗
┃
┃ গ্রুপে কোনো Review Candidate পাওয়া যায়নি 🌸
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
          threadID,
          messageID
        );
      }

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

      // REVIEW ONLY - NO AUTOMATIC REMOVAL
      return api.sendMessage(
`╔━━❖ 🔍 SCAN COMPLETE ❖━━╗
┃
┃ মোট Candidate: ${badUsers.length} জন
┃
┣━━━━━━━━━━━━━━━━━━
┃ ⚠️ যাচাই করে প্রয়োজনীয় ব্যবস্থা নিন।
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

POWERED BY ARIYAN SABBIR`,
        threadID,
        messageID
      );
    }
  }
};
