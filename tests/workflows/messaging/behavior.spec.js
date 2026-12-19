const { test, expect } = require("../../fixtures/base.js");
const { createFormatter } = require("../../mocks/common.js");
const {
  AnswerDecision,
} = require("../../../src/features/messageAnswering/answerDecision.js");
const {
  IllnessAnswering,
} = require("../../../src/features/messageAnswering/illnessAnswering.js");
const { promptParser } = require("../../../src/middleware/prompt.js");
const remotePhrases = require("../../../src/features/messageAnswering/keyPhrases/remoteWorkPhrases.json");
const sickPhrases = require("../../../src/features/messageAnswering/keyPhrases/gotSickToday.json");

test("group phrase and membership responses distinguish bot and users", ({
  dependencies,
}) => {
  dependencies["Common.AnswersFormatter"] = createFormatter();
  const decision = new AnswerDecision("bot");
  const illness = new IllnessAnswering();
  expect(
    decision.answerOnMembersRemoteWork(
      remotePhrases.startRemoteWork[0],
      "Alice",
    ),
  ).toBe("doNotDenyYourselfAnything:Alice");
  expect(
    decision.answerOnMembersRemoteWork("unmatched text", "Alice"),
  ).toBeUndefined();
  expect(illness.isContainsIllnessPhrase(sickPhrases.sickToday[0])).toBe(true);
  expect(illness.getAnswerMessage(sickPhrases.sickToday[0])).toBe(
    "getWellOnSickToday",
  );
  expect(illness.isContainsIllnessPhrase("unmatched text")).toBe(false);
  expect(decision.answerToNewMember("bot")).toBe("botIntroductionSerious");
  expect(decision.answerToNewMember("user")).toBe(
    "welcomToTheWLNTeam teamIntroduction",
  );
  expect(decision.answerToRemovedMember("bot", "Bot")).toBe(
    "botRemoveLastWords",
  );
  expect(decision.answerToRemovedMember("user", "Alice")).toBe(
    "goodbyeToTheUser:Alice",
  );
});

test("private command middleware parses commands but ignores group messages", async () => {
  const privateContext = {
    activity: { conversation: { isGroup: false }, text: "-iteration" },
  };
  let called = 0;
  await promptParser(privateContext, async () => {
    called++;
  });
  expect(privateContext.commands).toEqual([{ name: "iteration", value: null }]);
  const groupContext = {
    activity: { conversation: { isGroup: true }, text: "-iteration" },
  };
  await promptParser(groupContext, async () => {
    called++;
  });
  expect(groupContext.commands).toBeUndefined();
  expect(called).toBe(2);
});
