import Challenge from "../models/Challenge.js";
import Announcement from "../models/Announcement.js";

const DEFAULT_CHALLENGES = [
  {
    title: "Waste Segregation Day",
    description: "Separate wet and dry waste at home for one full day.",
    category: "Daily",
    points: 25,
    requiresProof: false,
  },
  {
    title: "Neighborhood Clean-up",
    description: "Spend 20 minutes cleaning your nearby street or lane.",
    category: "Daily",
    points: 40,
    requiresProof: false,
  },
  {
    title: "Carry Reusable Bag",
    description: "Use a reusable bag for all shopping today.",
    category: "Habit",
    points: 15,
    requiresProof: false,
  },
  {
    title: "Water Saver",
    description: "Reduce unnecessary tap usage and save water today.",
    category: "Daily",
    points: 20,
    requiresProof: false,
  },
  {
    title: "Plant a Tree",
    description: "Plant a sapling in your neighborhood, park, or courtyard and upload a photo.",
    category: "Weekly",
    points: 60,
    requiresProof: true,
  },
  {
    title: "Avoid Single-Use Plastic",
    description: "Complete a full day without any single-use plastic bags, cups, or straws.",
    category: "Daily",
    points: 30,
    requiresProof: false,
  },
  {
    title: "Participate in a Cleanliness Drive",
    description: "Join or organize a community cleanliness drive in your ward or village.",
    category: "Community",
    points: 75,
    requiresProof: true,
  },
  {
    title: "Segregate Household Waste",
    description: "Maintain separate bins for organic, recyclable, and hazardous household waste.",
    category: "Home",
    points: 35,
    requiresProof: false,
  },
];

const DEFAULT_ANNOUNCEMENTS = [
  {
    title: "Welcome to EcoSetu 2.0 — Clean Today, Green Tomorrow",
    description:
      "Citizens, Sanitation Workers, and City Admins are now connected on one platform. Track every environmental report live with unique Tracking IDs.",
    category: "General",
    isPublished: true,
  },
  {
    title: "Weekend Community Cleanliness Drive",
    description:
      "Join volunteers across urban wards and village panchayats this Sunday at 7:00 AM. Complete the Cleanliness Drive challenge to earn 75 eco-points!",
    category: "Drive",
    isPublished: true,
  },
];

export async function seedDefaultChallenges() {
  for (const item of DEFAULT_CHALLENGES) {
    await Challenge.updateOne(
      { title: item.title },
      { $setOnInsert: item },
      { upsert: true }
    );
  }

  const annCount = await Announcement.countDocuments();
  if (annCount === 0) {
    await Announcement.insertMany(DEFAULT_ANNOUNCEMENTS);
  }
}
