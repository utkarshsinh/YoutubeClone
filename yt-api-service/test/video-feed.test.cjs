const test = require("node:test");
const assert = require("node:assert/strict");
const {listProcessedVideos} = require("../functions/lib/video-feed");

// Keep query operations immutable and use only synthetic documents.
function collection(rows) {
  return {
    where(field, operator, value) {
      if (operator !== "==") throw new Error("Expected an equality filter");
      return collection(rows.filter((row) => row[field] === value));
    },
    limit(count) {
      return collection(rows.slice(0, count));
    },
    async get() {
      return {docs: rows.map((row) => ({data: () => row}))};
    },
  };
}

const pending = Array.from({length: 10}, (_, i) => ({
  id: `pending-${i}`,
  status: "processing",
}));
const ready = Array.from({length: 12}, (_, i) => ({
  id: `ready-${i}`,
  status: "processed",
  filename: `processed-sample-${i}.mp4`,
}));

test("the limit applies only to processed videos", async () => {
  const pair = ready.slice(0, 2);
  const feed = await listProcessedVideos(collection([...pending, ...pair]));
  assert.deepEqual(feed, pair);
  for (const video of feed) console.log(`/watch?v=${video.filename}`);
});

test("the feed still returns at most ten processed videos", async () => {
  const feed = await listProcessedVideos(collection(ready));
  assert.deepEqual(feed, ready.slice(0, 10));
});

test("exclude unfinished videos and unusable filenames", async () => {
  const feed = await listProcessedVideos(collection([
    {status: "processing", filename: "incomplete.mp4"},
    {status: "processed"},
    {status: "processed", filename: "  "},
    {status: "processed", filename: null},
    ready[0],
  ]));
  assert.deepEqual(feed, [ready[0]]);
});
