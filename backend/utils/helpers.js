export function sanitizeText(value, maxLen = 2000) {
  if (typeof value !== "string") return "";
  return value.replace(/[<>]/g, "").trim().slice(0, maxLen);
}

export function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isCitizenRole(role) {
  return role === "user" || role === "citizen";
}

export function computeCitizenBadges(totalPoints, completedCount, resolvedReportsCount) {
  const badges = [];
  if (totalPoints >= 50 || completedCount >= 1) {
    badges.push({ name: "Green Starter", icon: "sprout" });
  }
  if (totalPoints >= 150 || completedCount >= 4) {
    badges.push({ name: "Eco Warrior", icon: "shield" });
  }
  if (totalPoints >= 300 || resolvedReportsCount >= 3) {
    badges.push({ name: "Cleanliness Champion", icon: "trophy" });
  }
  if (totalPoints >= 500) {
    badges.push({ name: "Earth Guardian", icon: "globe" });
  }
  return badges;
}

export function computeWorkerBadges(completedCount, points) {
  const badges = [];
  if (completedCount >= 1) badges.push({ name: "First Responder" });
  if (completedCount >= 5 || points >= 200) badges.push({ name: "Field Hero" });
  if (completedCount >= 15 || points >= 600) badges.push({ name: "Sanitation Star" });
  return badges;
}
