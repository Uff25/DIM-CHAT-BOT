
const { getTime, drive } = global.utils;

module.exports = {
  config: {
    name: "leave",
    version: "2.0.0",
    author: "ARIYAN SABBIR",
    category: "events"
  },

  langs: {
    vi: {
      session1: "sáng",
      session2: "trưa",
      session3: "chiều",
      session4: "tối",
      leaveType1: "tự rời",
      defaultLeaveMessage: "{userName} đã {type} khỏi nhóm"
    },
    en: {
      session1: "morning",
      session2: "noon",
      session3: "afternoon",
      session4: "evening",
      leaveType1: "left",
      defaultLeaveMessage: "{userName} {type} the group"
    }
  },

  onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
    if (event.logMessageType !== "log:unsubscribe")
      return;

    const { threadID } = event;
    const { leftParticipantFbId } = event.logMessageData || {};

    if (!leftParticipantFbId)
      return;

    try {
      const threadData = await threadsData.get(threadID);

      if (!threadData.settings?.sendLeaveMessage)
        return;

      // Ignore bot leaving
      if (String(leftParticipantFbId) === String(api.getCurrentUserID()))
        return;

      // Only handle self-leave events
      if (String(leftParticipantFbId) !== String(event.author))
        return;

      const hours = Number(getTime("HH"));
      const threadName = threadData.threadName || "Group";
      const userName = await usersData.getName(leftParticipantFbId);

      let leaveMessage =
        threadData.data?.leaveMessage ||
        getLang("defaultLeaveMessage");

      const session =
        hours <= 10
          ? getLang("session1")
          : hours <= 12
            ? getLang("session2")
            : hours <= 18
              ? getLang("session3")
              : getLang("session4");

      const hasMention = leaveMessage.includes("{userNameTag}");

      leaveMessage = leaveMessage
        .replace(/\{userName\}|\{userNameTag\}/g, userName)
        .replace(/\{type\}/g, getLang("leaveType1"))
        .replace(/\{threadName\}|\{boxName\}/g, threadName)
        .replace(/\{time\}/g, String(hours))
        .replace(/\{session\}/g, session);

      const form = {
        body: leaveMessage
      };

      if (hasMention) {
        form.mentions = [{
          id: leftParticipantFbId,
          tag: userName
        }];
      }

      // Load leave attachments
      if (threadData.data?.leaveAttachment?.length) {
        const files = threadData.data.leaveAttachment;

        const attachments = await Promise.allSettled(
          files.map(file => drive.getFile(file, "stream"))
        );

        const validAttachments = attachments
          .filter(item => item.status === "fulfilled")
          .map(item => item.value);

        if (validAttachments.length) {
          form.attachment = validAttachments;
        }
      }

      // Send leave notification
      return message.send(form);

    } catch (error) {
      console.error("[LEAVE EVENT ERROR]", error);
    }
  }
};
