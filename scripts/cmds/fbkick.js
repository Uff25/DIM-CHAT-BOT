
const pendingKicks = new Map();

module.exports = {
  config: {
    name: "fbkick",
    version: "13.0.4",
    author: "ARIYAN SABBIR",
    countDown: 5,
    role: 2,
    shortDescription: "FB User Cleaner",
    longDescription: "Scan and confirm group member removal",
    category: "box chat",
    guide: "{pn}"
  },

  // BOT ADMIN CHECK
  isBotAdmin(senderID) {
    const admins = [
      ...(Array.isArray(global.GoatBot?.config?.adminBot)
        ? global.GoatBot.config.adminBot : []),

      ...(Array.isArray(global.config?.ADMINBOT)
        ? global.config.ADMINBOT : []),

      ...(Array.isArray(global.config?.adminBot)
        ? global.config.adminBot : [])
    ].map(String);

    return admins.includes(String(senderID));
  },

  // SCAN COMMAND
  onStart: async function ({ api, event }) {
    const { threadID, messageID, senderID } = event;

    try {
      if (!this.isBotAdmin(senderID)) {
        return api.sendMessage(
          "❌ শুধুমাত্র BOT ADMIN এই কমান্ড ব্যবহার করতে পারবে।",
          threadID,
          messageID
        );
      }

      const threadInfo = await api.getThreadInfo(threadID);

      if (!threadInfo || !Array.isArray(threadInfo.userInfo)) {
        return api.sendMessage(
          "❌ Group information পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      const botID = String(api.getCurrentUserID());

      const adminIDs = (threadInfo.adminIDs || []).map(a =>
        String(typeof a === "string" ? a : a.id)
      );

      if (!adminIDs.includes(botID)) {
        return api.sendMessage(
          "⚠️ প্রথমে বটকে গ্রুপ Admin বানাও।",
          threadID,
          messageID
        );
      }

      // CANDIDATE DETECTION
      const candidates = threadInfo.userInfo.filter(user => {
        if (!user || !user.id) return false;

        const id = String(user.id);

        if (id === String(senderID)) return false;
        if (id === botID) return false;
        if (adminIDs.includes(id)) return false;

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

      if (candidates.length === 0) {
        return api.sendMessage(
          "✅ কোনো Review Candidate পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      // LIMIT THE CONFIRMATION LIST
      const selected = candidates.slice(0, 30);

      const userList = selected.map((user, index) => {
        const name = user.name || "Unknown User";
        return `${index + 1}. ${name}\n   ID: ${user.id}`;
      }).join("\n\n");

      const extra = candidates.length > 30
        ? `\n\n⚠️ আরও ${candidates.length - 30} জন পাওয়া গেছে, তাদের এই তালিকায় রাখা হয়নি।`
        : "";

      const message =
`╔━━❖ 🔍 FBKICK SCAN ❖━━╗
┃
┃ মোট Candidate: ${selected.length} জন
┃
┣━━━━━━━━━━━━━━━━━━
${userList}
${extra}
┣━━━━━━━━━━━━━━━━━━
┃
┃ ⚠️ তালিকাটি যাচাই করো।
┃
┃ Kick করতে Reply দাও:
┃ CONFIRM
┃
┃ বাতিল করতে Reply দাও:
┃ CANCEL
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`;

      const sent = await api.sendMessage(
        message,
        threadID,
        messageID
      );

      // SAVE PENDING CONFIRMATION
      global.GoatBot.onReply.set(sent.messageID, {
        commandName: "fbkick",
        author: String(senderID),
        candidates: selected,
        threadID
      });

    } catch (error) {
      console.error("[FBKICK SCAN ERROR]", error);

      return api.sendMessage(
        `❌ Scan Error: ${error.message}`,
        threadID,
        messageID
      );
    }
  },

  // CONFIRMATION HANDLER
  onReply: async function ({ api, event, Reply }) {
    const { threadID, messageID, senderID, body } = event;

    try {
      if (String(senderID) !== String(Reply.author)) {
        return api.sendMessage(
          "❌ এই Confirmation শুধু কমান্ড ব্যবহারকারী দিতে পারবে।",
          threadID,
          messageID
        );
      }

      if (!this.isBotAdmin(senderID)) {
        return api.sendMessage(
          "❌ BOT ADMIN Permission পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      const answer = String(body || "").trim().toUpperCase();

      if (answer === "CANCEL") {
        global.GoatBot.onReply.delete(event.messageReply?.messageID);

        return api.sendMessage(
          "❎ FBKICK প্রক্রিয়া বাতিল করা হয়েছে।",
          threadID,
          messageID
        );
      }

      if (answer !== "CONFIRM") {
        return api.sendMessage(
          "⚠️ Kick করতে CONFIRM অথবা বাতিল করতে CANCEL লিখে Reply দাও।",
          threadID,
          messageID
        );
      }

      const botID = String(api.getCurrentUserID());
      const threadInfo = await api.getThreadInfo(threadID);

      const currentAdmins = (threadInfo.adminIDs || []).map(a =>
        String(typeof a === "string" ? a : a.id)
      );

      if (!currentAdmins.includes(botID)) {
        return api.sendMessage(
          "⚠️ বট এখন গ্রুপ Admin নয়। Kick করা সম্ভব নয়।",
          threadID,
          messageID
        );
      }

      await api.sendMessage(
        "⏳ Confirmation পাওয়া গেছে। নির্বাচিত Candidate-দের যাচাই করে Remove করা হচ্ছে...",
        threadID,
        messageID
      );

      let success = 0;
      let failed = 0;
      const failedNames = [];

      for (const user of Reply.candidates) {
        try {
          const userID = String(user.id);

          // NEVER REMOVE GROUP ADMINS OR THE BOT
          if (
            userID === botID ||
            currentAdmins.includes(userID)
          ) {
            continue;
          }

          await api.removeUserFromGroup(userID, threadID);
          success++;

        } catch (error) {
          failed++;
          failedNames.push(user.name || user.id);
          console.error("[FBKICK REMOVE ERROR]", error);
        }

        await new Promise(resolve => setTimeout(resolve, 1200));
      }

      return api.sendMessage(
`╔━━❖ ✅ FBKICK RESULT ❖━━╗
┃
┃ 👥 মোট Candidate: ${Reply.candidates.length}
┃
┃ ✅ সফলভাবে Remove: ${success}
┃ ❌ ব্যর্থ: ${failed}
┃
${failedNames.length
  ? `┣━━━━━━━━━━━━━━━━━━\n┃ Failed:\n${failedNames.slice(0, 10).map(n => `┃ • ${n}`).join("\n")}\n`
  : ""}
┣━━━━━━━━━━━━━━━━━━
┃ 🛡️ ARIYAN SECURITY SYSTEM
┃
╚━━❖ POWERED BY ARIYAN SABBIR ❖━━╝`,
        threadID,
        messageID
      );

    } catch (error) {
      console.error("[FBKICK CONFIRM ERROR]", error);

      return api.sendMessage(
        `❌ Kick Error: ${error.message}`,
        threadID,
        messageID
      );
    }
  }
};
