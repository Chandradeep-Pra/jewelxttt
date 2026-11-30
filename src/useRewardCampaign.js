import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardService } from './services/rewardService';
import { eligibleRewards, SPIN_DURATION_MS, wheelSlices, winningRotation } from './rewardWheel';
import { normaliseIndianMobile } from './contactValidation';

const read = (key) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* Browsing still works with storage disabled. */
  }
};

export function useRewardCampaign(service = rewardService) {
  const [campaign, setCampaign] = useState(null);
  const [phase, setPhase] = useState('ready');
  const [award, setAward] = useState(null);
  const [seen, setSeen] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [duration, setDuration] = useState(SPIN_DURATION_MS);
  const [contact, setContact] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const awardRef = useRef(null);
  const alive = useRef(true);
  const timer = useRef(null);
  const key = campaign ? `rajwada:reward:${campaign.id}` : '';

  useEffect(() => {
    alive.current = true;
    service
      .getCampaign()
      .then((configuration) => {
        if (!alive.current) return;
        setCampaign(configuration);
        const storedKey = `rajwada:reward:${configuration.id}`;
        setSeen(read(`${storedKey}:seen`) === '1');
        try {
          const saved = JSON.parse(read(storedKey));
          if (
            saved?.award?.id &&
            configuration.rewards.some((reward) => reward.id === saved.award.rewardId)
          ) {
            awardRef.current = saved.award;
            setAward(saved.award);
            setPhase(saved.completed ? 'complete' : 'contact');
          }
        } catch {
          /* Ignore incomplete or old anonymous preview state. */
        }
      })
      .catch(() => {
        if (alive.current) setCampaign(null);
      });
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, [service]);

  const markSeen = useCallback(() => {
    if (!key) return;
    write(`${key}:seen`, '1');
    setSeen(true);
  }, [key]);
  const finishSpin = useCallback(() => {
    clearTimeout(timer.current);
    setPhase((previous) => (previous === 'spinning' ? 'contact' : previous));
  }, []);
  const spin = async (reducedMotion) => {
    if (busy.current || awardRef.current || !eligibleRewards(campaign).length) return;
    busy.current = true;
    setError('');
    setPhase('requesting');
    try {
      let idempotencyKey = read(`${key}:spin-key`);
      if (!idempotencyKey) {
        idempotencyKey = crypto.randomUUID();
        write(`${key}:spin-key`, idempotencyKey);
      }
      const outcome = await service.spin({ campaignId: campaign.id, idempotencyKey });
      if (!alive.current) return;
      const slices = wheelSlices(campaign);
      const index = slices.findIndex((slice) => slice.id === outcome.rewardId);
      if (index < 0 || !outcome.id)
        throw new Error('Your spin could not be confirmed. Please try again.');
      awardRef.current = outcome;
      setAward(outcome);
      // Anonymous outcome only: no name, number, verification code or token is persisted.
      write(key, JSON.stringify({ award: outcome, completed: false }));
      const milliseconds = reducedMotion ? 0 : SPIN_DURATION_MS;
      setDuration(milliseconds);
      setRotation((previous) => winningRotation(previous, index, slices.length));
      setPhase('spinning');
      timer.current = setTimeout(finishSpin, milliseconds + (reducedMotion ? 0 : 180));
    } catch (cause) {
      if (alive.current) {
        setError(cause.message || 'Your spin could not start. Please try again.');
        setPhase('ready');
      }
    } finally {
      busy.current = false;
    }
  };
  const submitContact = async (details) => {
    if (busy.current || !awardRef.current) return;
    busy.current = true;
    const values = { name: details.name.trim(), phone: normaliseIndianMobile(details.phone) };
    setContact(values);
    setError('');
    setPhase('contact-submitting');
    try {
      const response = await service.requestOtp({
        phone: values.phone,
        awardId: awardRef.current.id,
      });
      if (alive.current) {
        setChallenge(response);
        setPhase('otp');
      }
    } catch (cause) {
      if (alive.current) {
        setError(cause.message || 'Could not prepare verification. Please try again.');
        setPhase('contact');
      }
    } finally {
      busy.current = false;
    }
  };
  const resend = async () => {
    if (busy.current || !challenge || Date.now() < challenge.resendAt) return;
    busy.current = true;
    setError('');
    setPhase('otp-resending');
    try {
      const response = await service.requestOtp({
        phone: contact.phone,
        previousChallengeId: challenge.id,
        awardId: awardRef.current.id,
      });
      if (alive.current) {
        setChallenge(response);
        setPhase('otp');
      }
    } catch (cause) {
      if (alive.current) {
        setError(cause.message || 'Could not prepare another code.');
        setPhase('otp');
      }
    } finally {
      busy.current = false;
    }
  };
  const verifyAndClaim = async (code) => {
    if (busy.current || !challenge || !awardRef.current) return;
    busy.current = true;
    setError('');
    setPhase('verifying');
    try {
      const verification = await service.verifyOtp({ challengeId: challenge.id, code });
      if (!alive.current) return;
      setPhase('claiming');
      const receipt = await service.claim({
        award: awardRef.current,
        ...contact,
        verificationToken: verification.token,
      });
      if (!alive.current) return;
      if (!receipt || !['preview', 'claimed'].includes(receipt.status))
        throw new Error('The claim was not confirmed. Please try again.');
      write(key, JSON.stringify({ award: awardRef.current, completed: true }));
      setContact(null);
      setChallenge(null);
      setPhase('complete');
    } catch (cause) {
      if (alive.current) {
        setError(cause.message || 'Could not confirm your claim. Please try again.');
        setPhase('otp');
      }
    } finally {
      busy.current = false;
    }
  };
  return {
    campaign,
    available: eligibleRewards(campaign).length > 0,
    seen,
    phase,
    award,
    reward: campaign?.rewards.find((reward) => reward.id === award?.rewardId),
    rotation,
    duration,
    contact,
    challenge,
    error,
    markSeen,
    spin,
    finishSpin,
    submitContact,
    resend,
    verifyAndClaim,
    changeNumber() {
      if (!busy.current) {
        setError('');
        setPhase('contact');
      }
    },
  };
}
