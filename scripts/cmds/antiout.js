
const processedEvents = new Set();

function toBoldStyle(text) {
  if (text === null || text === undefined) return "";

  const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bold = [
    ..."𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙",
    ..."𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳",
    ..."𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗"
  ];

  return String(text).split("").map(char => {
    const index = normal.indexOf(char);
    return index === -1 ? char : bold[index];
  }).join("");
}

const BRAND = "𝐀𝐑𝐈𝐘𝐀𝐍 𝐒𝐀𝐁𝐁𝐈𝐑";

function footer() {
  return `\n\n_𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐛𝐲 ${BRAND} ⚡_`;
}

module.exports = {
  config: {
    name: "antiout",
    version: "8.0.0",
    author: "ARIYAN SABBIR",
    countDown: 5,
    role: 0,
    shortDescription: "Enable or disable antiout",
    longDescription: "Automatically re-add members who leave the group.",
    category: "box chat",
    guide: "{pn} [on | off]"
  },

  onStart: async function ({ message, event, threadsData, args }) {
    const threadID = event.threadID;
    const option = (args[0] || "").toLowerCase();

    if (!["on", "off"].includes(option)) {
      return message.reply(
        `⚙️ 𝐀𝐍𝐓𝐈𝐎𝐔𝐓 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒\n\nব্যবহার:\n• antiout on\n• antiout off\n\n${BRAND}`
      );
    }

    const enabled = option === "on";

    await threadsData.set(
      threadID,
      enabled,
      "settings.antiout"
    );

    return message.reply(
      enabled
        ? `✅ 𝐀𝐍𝐓𝐈𝐎𝐔𝐓 𝐄𝐍𝐀𝐁𝐋𝐄𝐃 🔥${footer()}`
        : `❌ 𝐀𝐍𝐓𝐈𝐎𝐔𝐓 𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃${footer()}`
    );
  },

  onEvent: async function ({ api, event, threadsData }) {
    if (event.logMessageType !== "log:unsubscribe") return;
    if (!event.logMessageData?.leftParticipantFbId) return;

    const threadID = event.threadID;
    const userId = String(event.logMessageData.leftParticipantFbId);
    const botID = String(api.getCurrentUserID());

    if (userId === botID) return;

    // Antiout setting
    const antiout = await threadsData.get(
      threadID,
      "settings.antiout"
    );

    if (!antiout) return;

    // Duplicate event protection
    const eventKey = `${threadID}_${userId}_${event.timestamp || Date.now()}`;

    if (processedEvents.has(eventKey)) return;

    processedEvents.add(eventKey);

    // Keep memory usage limited
    if (processedEvents.size > 1000) {
      processedEvents.clear();
    }

    try {
      let leaveData = await threadsData.get(
        threadID,
        "data.leaveCount"
      ) || {};

      const count = (Number(leaveData[userId]) || 0) + 1;

      leaveData[userId] = count;

      await threadsData.set(
        threadID,
        leaveData,
        "data.leaveCount"
      );

      const styledCount = toBoldStyle(count);

      // More than 5 leaves: do not auto-add again
      if (count > 5) {
        return api.sendMessage(
          `🛑 ${styledCount} বার গ্রুপ ছেড়েছিস! 🤡

তুই এখন "𝐄𝐬𝐜𝐚𝐩𝐞 𝐋𝐞𝐠𝐞𝐧𝐝" 💀🏆

এই সদস্যকে আর অটো-অ্যাড করা হবে না।
প্রয়োজনে গ্রুপ অ্যাডমিনকে যোগাযোগ করতে বলো।${footer()}`,
          threadID
        );
      }

      // Try to re-add member
      try {
        await api.addUserToGroup(userId, threadID);
      } catch (addError) {
        console.error("[ANTIOUT ADD ERROR]", addError);

        return api.sendMessage(
          `⚠️ সদস্যকে আবার গ্রুপে যুক্ত করা যায়নি।

সম্ভাব্য কারণ:
• বটের অ্যাডমিন অনুমতি নেই
• সদস্যের অ্যাকাউন্টে সীমাবদ্ধতা আছে
• Facebook API সাময়িকভাবে কাজ করছে না

𝐋𝐞𝐚𝐯𝐞 𝐂𝐨𝐮𝐧𝐭: ${styledCount}/𝟓${footer()}`,
          threadID
        );
      }

      // Get user information
      let userName = "Unknown Member";

      try {
        const userInfo = await api.getUserInfo(userId);
        userName = userInfo?.[userId]?.name || userName;
      } catch (error) {
        console.error("[ANTIOUT USER INFO ERROR]", error);
      }

      const styledName = toBoldStyle(userName);

      // Runner Pro nickname after 3 leaves
      if (count >= 3) {
        try {
          await api.changeNickname(
            "𝐑𝐮𝐧𝐧𝐞𝐫 𝐏𝐫𝐨 🏃‍♂️🔥",
            threadID,
            userId
          );
        } catch (error) {
          console.error("[ANTIOUT NICKNAME ERROR]", error);
        }
      }

      let body = "";
      let mentions = [];

      if (count === 4) {
        body = `😏🔥 ${styledName} ৪ বার পালিয়েছিস!!

𝐑𝐞𝐬𝐮𝐦𝐞 তে লিখবি —
"𝐏𝐫𝐨𝐟𝐞𝐬𝐬𝐢𝐨𝐧𝐚𝐥 𝐆𝐫𝐨𝐮𝐩 𝐋𝐞𝐚𝐯𝐞𝐫 – 𝟒 𝐘𝐞𝐚𝐫𝐬 𝐄𝐱𝐩𝐞𝐫𝐢𝐞𝐧𝐜𝐞" 🤡📄

আর একবার করলে শেষ সতর্কবার্তা! 💀${footer()}`;
      }

      else if (count === 3) {
        body = `💀 ${styledName} আবার পালিয়েছে!

৩ বার 𝐚𝐥𝐫𝐞𝐚𝐝𝐲 🤡
তুই এখন 𝐨𝐟𝐟𝐢𝐜𝐢𝐚𝐥𝐥𝐲 𝐑𝐮𝐧𝐧𝐞𝐫 𝐏𝐫𝐨 🏃‍♂️🔥

𝐒𝐞𝐜𝐮𝐫𝐢𝐭𝐲 তোর উপর নজর রাখতেছে 👀${footer()}`;
      }

      else if (count === 5) {
        body = `⚠️ 𝐋𝐀𝐒𝐓 𝐖𝐀𝐑𝐍𝐈𝐍𝐆

${styledName}

৫ বার গ্রুপ ছেড়েছিস! 😈
আর একবার করলে অটো-অ্যাড বন্ধ হয়ে যাবে।

𝐁𝐨𝐭 𝐢𝐬 𝐰𝐚𝐭𝐜𝐡𝐢𝐧𝐠 𝐲𝐨𝐮 🕵️‍♂️🔥${footer()}`;
      }

      else {
        body = `🚨🔍 𝐀𝐍𝐓𝐈𝐎𝐔𝐓 𝐀𝐋𝐄𝐑𝐓! 🚨

${styledName} গ্রুপ ছেড়ে চলে গিয়েছিল 🏃‍♂️💨
কিন্তু আবার গ্রুপে যুক্ত হয়েছে! 📡😎

𝐌𝐢𝐬𝐬𝐢𝐨𝐧: 𝐑𝐞-𝐀𝐝𝐝𝐞𝐝 𝐒𝐮𝐜𝐜𝐞𝐬𝐬𝐟𝐮𝐥𝐥𝐲 ✅🔥

𝐋𝐞𝐚𝐯𝐞 𝐂𝐨𝐮𝐧𝐭: ${styledCount}/𝟓${footer()}`;
      }

      mentions = [{
        tag: userName,
        id: userId
      }];

      return api.sendMessage(
        { body, mentions },
        threadID
      );

    } catch (error) {
      console.error("[ANTIOUT EVENT ERROR]", error);

      return api.sendMessage(
        `❌ Antiout প্রসেস করতে সমস্যা হয়েছে।

Error: ${error.message || "Unknown error"}${footer()}`,
        threadID
      );
    }
  }
};
