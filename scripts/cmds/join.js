
let designIndex = 0;

const VISIBLE_AUTHOR = "ARIYAN SABBIR";
const BRAND = "👑 𝐀𝐑𝐈𝐘𝐀𝐍 𝐒𝐀𝐁𝐁𝐈𝐑 👑";

module.exports = {
	config: {
		name: "join",
		version: "2.0.0",
		author: VISIBLE_AUTHOR,
		countDown: 5,
		role: 2,
		shortDescription: "Get group list and join by serial number",
		category: "System",
		guide: {
			en: "{pn}"
		}
	},

	onStart: async function ({ api, event }) {
		const { threadID, messageID } = event;

		try {
			const allThreads = await api.getThreadList(100, null, ["INBOX"]) || [];
			const groupList = allThreads.filter(
				t => t.isGroup && t.isSubscribed && t.threadID
			);

			if (!groupList.length) {
				return api.sendMessage(
					`${BRAND}
━━━━━━━━━━━━━━━━━━
❌ বটের কাছে কোনো সচল গ্রুপ পাওয়া যায়নি!
━━━━━━━━━━━━━━━━━━
🛡️ OFFICIAL SYSTEM`,
					threadID,
					messageID
				);
			}

			const designs = [
				(list) => {
					let text = `📜 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓 📜\n━━━━━━━━━━━━━━━━━━\n`;

					list.forEach((group, index) => {
						text += `${index + 1}. ${group.name || "Unknown Group"}\n`;
					});

					text += `\n━━━━━━━━━━━━━━━━━━\n👉 যে গ্রুপে জয়েন হতে চান, সেই সিরিয়াল নাম্বারটি রিপ্লাই দিন।`;
					text += `\n\n👑 ${VISIBLE_AUTHOR}`;

					return text;
				},

				(list) => {
					let text = `╭─❖ 𝐕𝐈𝐏 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓 ❖─╮\n\n`;

					list.forEach((group, index) => {
						text += `┃ ${index + 1} ➤ ${group.name || "Unknown Group"}\n`;
					});

					text += `\n╰────────❖────────╯`;
					text += `\n👑 𝐁𝐎𝐓 𝐎𝐖𝐍𝐄𝐑`;
					text += `\n👑 ${VISIBLE_AUTHOR}`;
					text += `\n\n🪬 যে গ্রুপে জয়েন হতে চান,`;
					text += `\n🔢 সেই নাম্বারটি রিপ্লাই দিন।`;

					return text;
				},

				(list) => {
					let text = `┏❖💠 𝐆𝐑𝐎𝐔𝐏 𝐏𝐀𝐍𝐄𝐋 💠❖┓\n`;

					list.forEach((group, index) => {
						text += `〔 ${index + 1} 〕 ${group.name || "Unknown Group"}\n`;
					});

					text += `\n┗━━❖━━━━━━━━━❖━━┛`;
					text += `\n👑 𝐎𝐖𝐍𝐄𝐑: ${VISIBLE_AUTHOR}`;
					text += `\n\n👉 জয়েন করতে সিরিয়াল নাম্বার রিপ্লাই দিন।`;

					return text;
				},

				(list) => {
					let text = `${BRAND}\n━━━━━━━━━━━━━━━━━━\n📜 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓:\n\n`;

					list.forEach((group, index) => {
						text += `» ${index + 1}. ${group.name || "Unknown Group"}\n`;
					});

					text += `━━━━━━━━━━━━━━━━━━`;
					text += `\n🔢 জয়েন করতে সিরিয়াল নাম্বার রিপ্লাই দিন!`;
					text += `\n━━━━━━━━━━━━━━━━━━`;
					text += `\n🛡️ ARIYAN OFFICIAL SYSTEM`;

					return text;
				}
			];

			const msg = designs[designIndex](groupList);

			designIndex = (designIndex + 1) % designs.length;

			return api.sendMessage(msg, threadID, (err, info) => {
				if (err) {
					console.error("[JOIN SEND ERROR]", err);
					return;
				}

				global.GoatBot.onReply.set(info.messageID, {
					commandName: "join",
					messageID: info.messageID,
					author: event.senderID,
					groupList
				});
			}, messageID);

		} catch (error) {
			console.error("[JOIN ERROR]", error);

			return api.sendMessage(
				`${BRAND}
━━━━━━━━━━━━━━━━━━
❌ গ্রুপ লিস্ট পাওয়া যাচ্ছে না।
🥱 কিছুক্ষণ পর আবার চেষ্টা করুন।
━━━━━━━━━━━━━━━━━━
🛡️ ARIYAN OFFICIAL SYSTEM`,
				threadID,
				messageID
			);
		}
	},

	onReply: async function ({ api, event, Reply }) {
		const { threadID, messageID, body, senderID } = event;
		const { author, groupList } = Reply;

		if (senderID !== author)
			return;

		const input = (body || "").trim();

		if (!/^\d+$/.test(input)) {
			return api.sendMessage(
				`${BRAND}
━━━━━━━━━━━━━━━━━━
❌ ভুল সিরিয়াল নাম্বার!
✅ সঠিক নাম্বার দিয়ে রিপ্লাই দিন।
━━━━━━━━━━━━━━━━━━
🛡️ ARIYAN OFFICIAL SYSTEM`,
				threadID,
				messageID
			);
		}

		const index = parseInt(input, 10) - 1;

		if (index < 0 || !groupList[index]) {
			return api.sendMessage(
				`${BRAND}
━━━━━━━━━━━━━━━━━━
❌ এই সিরিয়াল নাম্বারটি লিস্টে নেই!
✅ সঠিক নাম্বার দিয়ে আবার চেষ্টা করুন।
━━━━━━━━━━━━━━━━━━`,
				threadID,
				messageID
			);
		}

		const targetGroup = groupList[index];
		const targetThreadID = targetGroup.threadID;
		const groupName = targetGroup.name || "Selected Group";

		try {
			await api.addUserToGroup(senderID, targetThreadID);

			api.sendMessage(
				`${BRAND}
━━━━━━━━━━━━━━━━━━
✅ আপনাকে গ্রুপে যুক্ত করা হয়েছে!
👥 Group: ${groupName}
🆔 Group ID: ${targetThreadID}
━━━━━━━━━━━━━━━━━━
🛡️ ARIYAN OFFICIAL SYSTEM`,
				threadID,
				messageID
			);

			const alertTargetMsg =
				`${BRAND}
━━━━━━━━━━━━━━━━━━
🔔 𝐍𝐄𝐖 𝐌𝐄𝐌𝐁𝐄𝐑 𝐉𝐎𝐈𝐍𝐄𝐃!
👤 একজন নতুন সদস্য গ্রুপে যুক্ত হয়েছেন।
🛡️ Welcome to the group!
━━━━━━━━━━━━━━━━━━
👑 POWERED BY ARIYAN SABBIR`;

			api.sendMessage(alertTargetMsg, targetThreadID);

		} catch (error) {
			console.error("[JOIN ADD ERROR]", error);

			api.sendMessage(
				`${BRAND}
━━━━━━━━━━━━━━━━━━
❌ গ্রুপে যুক্ত করা যায়নি!
সম্ভাব্য কারণ:
• আপনি ইতোমধ্যে গ্রুপে আছেন।
• বটের Admin Permission নেই।
• গ্রুপে সদস্য যুক্ত করার সীমাবদ্ধতা রয়েছে।
🆔 Group ID: ${targetThreadID}
━━━━━━━━━━━━━━━━━━
🛡️ ARIYAN OFFICIAL SYSTEM`,
				threadID,
				messageID
			);
		}
	}
};
