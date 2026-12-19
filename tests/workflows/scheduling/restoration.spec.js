const { test, expect } = require("../../fixtures/scheduling.js");
const {
  HolidaySheduler,
} = require("../../../src/features/proactiveMessaging/holidayReminder/holidayScheduler.js");
const {
  Сongratulator,
} = require("../../../src/features/proactiveMessaging/birthdayCongratulation/congratulator.js");
const {
  NewIteration,
} = require("../../../src/features/proactiveMessaging/iterationUpdate/newIteration.js");
const {
  WeeklyReminder,
} = require("../../../src/features/proactiveMessaging/weeklyReminder/weeklyReminder.js");
const {
  restoreScheduledEventsAsync,
} = require("../../../src/startup/restore.js");

test("restoration schedules jobs and preserves current duplicate behavior", async ({
  scheduling,
}) => {
  const date = "2030-01-02T03:04:05Z";
  const bot = {
    holidays: new HolidaySheduler([
      { date, name: "Holiday", selebration: "Celebrate" },
    ]),
    congratulator: new Сongratulator([{ date, name: "Alice" }]),
    weeklyReminder: new WeeklyReminder(),
    iterationsNotification: new NewIteration(),
  };
  const errors = [];
  await restoreScheduledEventsAsync(bot, scheduling.deliver, (error) =>
    errors.push(error),
  );
  expect(errors).toEqual([]);
  expect(scheduling.jobs).toHaveLength(7);
  expect(scheduling.jobs.every((job) => job.options.timezone === "UTC")).toBe(
    true,
  );
  expect(scheduling.jobs.filter((job) => !job.destroyed)).toHaveLength(6);
  for (const job of scheduling.jobs.filter((job) => !job.destroyed))
    await job.callback();
  expect(scheduling.sent).toContainEqual(["group", "Holiday"]);
  expect(scheduling.sent).toContainEqual(["private", "Celebrate"]);
  expect(scheduling.sent).toContainEqual([
    "group",
    "С днём рождения, *Alice*!",
  ]);
  expect(scheduling.sent).toContainEqual(["group", "reminder"]);
  expect(scheduling.sent).toContainEqual(["private", "reminder"]);
  expect(scheduling.sent).toContainEqual(["group", "iteration message"]);
  expect(scheduling.sent).not.toContainEqual(["private", "iteration message"]);
  await bot.holidays.schedule(scheduling.deliver);
  expect(scheduling.jobs.slice(-2).every((job) => job.destroyed)).toBe(true);
});
