import type {CollectionReference} from "firebase-admin/firestore";

/**
 * List up to ten processed videos with nonblank filenames.
 * @param {CollectionReference} videos Firestore video collection.
 * @return {Promise<Array>} Processed video metadata for the home page.
 */
export async function listProcessedVideos(videos: CollectionReference) {
  // The worker creates a processing record before it has an output file.
  const snapshot = await videos
    .where("status", "==", "processed")
    .limit(10)
    .get();

  return snapshot.docs
    .map((doc) => doc.data())
    .filter((video) =>
      typeof video.filename === "string" && video.filename.trim() !== ""
    );
}
