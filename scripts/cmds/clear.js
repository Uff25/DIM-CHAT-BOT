
module.exports = {
  config: {
    name: "clear",
    aliases: ["clearbot", "clearmsg"],
    author: "ARIYAN SABBIR",
    version: "3.0.0",
    cooldowns: 10,
    role: 2,
    shortDescription: {
      en: "Delete bot messages from the current chat"
    },
    longDescription: {
      en: "Unsend messages sent by the bot in the current chat"
    },
    category: "owner",
    guide: {
      en: "{p}clear"
    }
  },

  onStart: async function ({ api, event }) {
    const threadID = event.threadID;
    const botID = String(api.getCurrentUserID());

    try {
      const messages = await api.getThreadHistory(threadID, 100);

      if (!Array.isArray(messages) || messages.length === 0) {
        return api.sendMessage(
          "❌ কোনো মেসেজ পাওয়া যায়নি!",
          threadID
        );
      }

      const botMessages = messages.filter(message =>
        String(message.senderID) === botID &&
        message.messageID
      );

      if (botMessages.length === 0) {
        return api.sendMessage(
          "ℹ️ এই চ্যাটে বটের কোনো মেসেজ পাওয়া যায়নি!",
          threadID
        );
      }

      let deleted = 0;
      let failed = 0;

      for (const message of botMessages) {
        try {
          await api.unsendMessage(message.messageID);
          deleted++;
        } catch (error) {
          failed++;
        }
      }

      return api.sendMessage(
        `╭━━━〔 ARIYAN CLEAR 〕━━━╮
┃
┃ ✅ Deleted: ${deleted}
┃ ❌ Failed: ${failed}
┃
╰━━━━━━━━━━━━━━━━━━╯
✦ POWERED BY ARIYAN SABBIR`,
        threadID
      );

    } catch (error) {
      console.error("[ARIYAN CLEAR ERROR]", error);

      return api.sendMessage(
        "❌ মেসেজ ক্লিয়ার করতে সমস্যা হয়েছে!",
        threadID
      );
    }
  }
};
