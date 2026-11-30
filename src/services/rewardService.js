import { rewardCampaign } from '../data/rewardCampaign.js';
import { chooseReward } from '../rewardWheel.js';
import { normaliseIndianMobile, validateContactDetails } from '../contactValidation.js';

const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

// Explicit local preview adapter. It sends no requests, SMS or contact data. Replace this
// adapter with server calls when the CMS/rewards service is connected; never trust browser
// eligibility, random selection or verification as production award authority.
export function createPreviewRewardService(
  campaign = rewardCampaign,
  random = secureRandom,
  now = Date.now,
) {
  const spins = new Map();
  const challenges = new Map();
  const verified = new Map();
  const receipts = new Map();
  return {
    async getCampaign() {
      return campaign;
    },
    async spin({ idempotencyKey }) {
      if (!spins.has(idempotencyKey)) {
        const reward = chooseReward(campaign, random);
        spins.set(idempotencyKey, { id: crypto.randomUUID(), rewardId: reward.id });
      }
      return spins.get(idempotencyKey);
    },
    async requestOtp({ phone, previousChallengeId }) {
      const mobile = normaliseIndianMobile(phone);
      if (!mobile) throw new Error('Please enter a valid mobile number.');
      const previous = challenges.get(previousChallengeId);
      if (previous && previous.resendAt > now())
        throw new Error('Please wait before requesting another code.');
      if (previousChallengeId) challenges.delete(previousChallengeId);
      const challenge = {
        id: crypto.randomUUID(),
        phone: mobile,
        resendAt: now() + 30000,
        expiresAt: now() + 300000,
      };
      challenges.set(challenge.id, challenge);
      return { id: challenge.id, resendAt: challenge.resendAt, previewCode: '123456' };
    },
    async verifyOtp({ challengeId, code }) {
      const challenge = challenges.get(challengeId);
      if (!challenge || challenge.expiresAt < now())
        throw new Error('This code has expired. Please request another one.');
      if (code !== '123456') throw new Error('That code doesn’t match. Please try again.');
      const token = crypto.randomUUID();
      verified.set(token, { phone: challenge.phone, expiresAt: now() + 300000 });
      challenges.delete(challengeId);
      return { token };
    },
    async claim({ award, name, phone, verificationToken }) {
      if (receipts.has(award.id)) return receipts.get(award.id);
      const errors = validateContactDetails({ name, phone });
      if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
      const verification = verified.get(verificationToken);
      if (
        !verification ||
        verification.expiresAt < now() ||
        verification.phone !== normaliseIndianMobile(phone)
      ) {
        throw new Error('Please verify this phone number before claiming.');
      }
      if (!campaign.rewards.some((reward) => reward.id === award.rewardId))
        throw new Error('This reward is no longer available.');
      verified.delete(verificationToken);
      const receipt = { status: 'preview', awardId: award.id };
      receipts.set(award.id, receipt);
      return receipt;
    },
  };
}

export const rewardService = createPreviewRewardService();
