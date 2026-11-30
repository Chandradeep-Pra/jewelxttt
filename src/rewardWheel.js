export function eligibleRewards(campaign) {
  if (!campaign?.enabled || !Array.isArray(campaign.rewards)) return [];
  return campaign.rewards.filter(
    (reward) =>
      reward.enabled !== false &&
      reward.id &&
      reward.title &&
      Array.isArray(reward.label) &&
      Number.isFinite(reward.weight) &&
      reward.weight > 0,
  );
}

export function wheelSlices(campaign) {
  const rewards = eligibleRewards(campaign);
  if (!rewards.length) return [];
  // Repeat one or two eligible outcomes instead of advertising unavailable prizes.
  const length = rewards.length < 3 ? 6 : rewards.length;
  return Array.from({ length }, (_, index) => ({
    ...rewards[index % rewards.length],
    slice: index,
  }));
}

export function chooseReward(campaign, random) {
  const rewards = eligibleRewards(campaign);
  if (!rewards.length) throw new Error('This invitation is not available right now.');
  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1)
    throw new Error('Please try your spin again.');
  const total = rewards.reduce((sum, reward) => sum + reward.weight, 0);
  if (!Number.isFinite(total)) throw new Error('This invitation is not available right now.');
  let position = sample * total;
  for (const reward of rewards) {
    position -= reward.weight;
    if (position < 0) return reward;
  }
  return rewards.at(-1);
}

export function winningRotation(current, sliceIndex, sliceCount) {
  const target = ((((-(sliceIndex + 0.5) * 360) / sliceCount) % 360) + 360) % 360;
  const normal = ((current % 360) + 360) % 360;
  return current + 2 * 360 + ((target - normal + 360) % 360);
}

export function slicePath(index, count, radius = 200) {
  const start = (index * 2 * Math.PI) / count - Math.PI / 2;
  const end = ((index + 1) * 2 * Math.PI) / count - Math.PI / 2;
  const point = (angle) => `${200 + Math.cos(angle) * radius},${200 + Math.sin(angle) * radius}`;
  return `M200,200 L${point(start)} A${radius},${radius} 0 ${end - start > Math.PI ? 1 : 0} 1 ${point(end)} Z`;
}
export const SPIN_DURATION_MS = 7000;
