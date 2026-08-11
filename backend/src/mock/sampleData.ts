import type { CandidateMoment } from "../services/ai/aiProvider.js";
import type { Transcript } from "../types/index.js";

/**
 * Sample transcript and moments used by mock providers so the full product flow
 * works end-to-end without external credentials. Represents a fictional ~50
 * minute tech/business talk. Times are in seconds.
 */
export const SAMPLE_TRANSCRIPT: Omit<Transcript, "id" | "created_at" | "project_id"> = {
  language: "en",
  text: `Welcome everyone. Today I want to talk about a mistake almost every creator makes when they start. (00:42) We obsess over the perfect camera, the perfect mic, the perfect lighting. But none of that matters if nobody watches past the first three seconds. (03:15) The truth is, retention is a design problem, not a production problem. (07:50) When I launched my first channel I spent two thousand dollars on gear and made twelve videos that got nine views each. (12:21) Here is the business lesson nobody tells you: distribution beats production every single time. (15:30) You can have the most beautiful video in the world and if the thumbnail lies, people leave. (19:05) The weirdest growth hack I ever tried was replying to every single comment within the first hour. My watch time doubled. (23:40) Nobody talks about this but the algorithm rewards consistency far more than quality in the first six months. (27:42) There is a story I rarely tell. I almost quit after my thirtieth video. Then one clip hit and suddenly everything changed. (31:10) If you are starting today, do not build a studio. Build a system. (35:55) The creators who win are not the most talented, they are the most consistent. (41:20) And finally, the thing that changed everything for me was treating every video like a product, not a performance.`,
  segments: [
    { id: "s1", start: 0, end: 12, text: "Welcome everyone. Today I want to talk about a mistake almost every creator makes when they start." },
    { id: "s2", start: 12, end: 28, text: "We obsess over the perfect camera, the perfect mic, the perfect lighting. But none of that matters if nobody watches past the first three seconds." },
    { id: "s3", start: 195, end: 210, text: "The truth is, retention is a design problem, not a production problem." },
    { id: "s4", start: 470, end: 492, text: "When I launched my first channel I spent two thousand dollars on gear and made twelve videos that got nine views each." },
    { id: "s5", start: 741, end: 763, text: "Here is the business lesson nobody tells you: distribution beats production every single time." },
    { id: "s6", start: 930, end: 951, text: "You can have the most beautiful video in the world and if the thumbnail lies, people leave." },
    { id: "s7", start: 1145, end: 1172, text: "The weirdest growth hack I ever tried was replying to every single comment within the first hour. My watch time doubled." },
    { id: "s8", start: 1422, end: 1449, text: "Nobody talks about this but the algorithm rewards consistency far more than quality in the first six months." },
    { id: "s9", start: 1662, end: 1695, text: "There is a story I rarely tell. I almost quit after my thirtieth video. Then one clip hit and suddenly everything changed." },
    { id: "s10", start: 1870, end: 1892, text: "If you are starting today, do not build a studio. Build a system." },
    { id: "s11", start: 2155, end: 2178, text: "The creators who win are not the most talented, they are the most consistent." },
    { id: "s12", start: 2480, end: 2505, text: "And finally, the thing that changed everything for me was treating every video like a product, not a performance." },
  ].map((s) => ({
    ...s,
    words: [
      { word: s.text.split(" ")[0] || "word", start: s.start, end: s.end, confidence: 0.95 },
    ],
  })),
};

export const SAMPLE_MOMENTS: CandidateMoment[] = [
  {
    start: 741,
    end: 794,
    score: 94,
    reason: "Strong curiosity hook followed by a surprising, contrarian insight.",
    hook: "Nobody tells you this about growing on YouTube.",
    title: "The Business Lesson Nobody Tells You",
    category: "business",
  },
  {
    start: 1662,
    end: 1710,
    score: 91,
    reason: "Emotional, relatable story with a satisfying turn.",
    hook: "I almost quit. Then this happened.",
    title: "The Story I Rarely Tell",
    category: "story",
  },
  {
    start: 1145,
    end: 1188,
    score: 88,
    reason: "Counterintuitive growth hack with a concrete result.",
    hook: "This weird hack doubled my watch time.",
    title: "The Comment Hack That Doubled Watch Time",
    category: "growth",
  },
  {
    start: 12,
    end: 60,
    score: 86,
    reason: "Destroys a common myth creators believe.",
    hook: "Your gear does not matter. Here is why.",
    title: "Gear Is Not The Problem",
    category: "education",
  },
  {
    start: 1422,
    end: 1465,
    score: 83,
    reason: "Quotable, slightly controversial statement about algorithms.",
    hook: "The algorithm rewards this more than quality.",
    title: "Consistency Beats Quality (At First)",
    category: "growth",
  },
  {
    start: 1870,
    end: 1912,
    score: 80,
    reason: "Actionable advice, clean standalone context.",
    hook: "Stop building a studio. Do this instead.",
    title: "Build A System, Not A Studio",
    category: "education",
  },
  {
    start: 2480,
    end: 2520,
    score: 78,
    reason: "Strong mindset reframe that resonates with creators.",
    hook: "Treat videos like products, not performances.",
    title: "Every Video Is A Product",
    category: "mindset",
  },
  {
    start: 195,
    end: 235,
    score: 75,
    reason: "Clear framework statement, concise.",
    hook: "Retention is a design problem.",
    title: "Retention Is A Design Problem",
    category: "education",
  },
  {
    start: 930,
    end: 970,
    score: 72,
    reason: "Useful thumbnail honesty lesson.",
    hook: "Your thumbnail is lying to people.",
    title: "Why Your Thumbnail Kills Retention",
    category: "growth",
  },
  {
    start: 2155,
    end: 2195,
    score: 70,
    reason: "Motivational, debate-worthy claim.",
    hook: "Talent loses to consistency.",
    title: "Consistency Beats Talent",
    category: "mindset",
  },
];

export const SAMPLE_VIDEO_META = {
  title: "Why Most Creators Fail (And The Fix)",
  duration: 2520,
  author: "CreatorLab",
};
