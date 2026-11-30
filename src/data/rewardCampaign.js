// The preview service is the only consumer of this sample configuration. A future CMS/API
// supplies this same public campaign shape; eligibility and final awards belong on the server.
export const rewardCampaign = {
  id: 'rajwada-welcome-preview-v1',
  enabled: true,
  preview: true,
  autoOpenAfterMs: 12000,
  rewards: [
    {
      id: 'welcome',
      label: ['₹500', 'benefit'],
      title: '₹500 showroom benefit',
      weight: 1,
      tone: 'ivory',
    },
    {
      id: 'making',
      label: ['Making', 'offer'],
      title: 'A making-charge offer',
      weight: 1,
      tone: 'emerald',
    },
    {
      id: 'wrapping',
      label: ['Gift', 'wrapping'],
      title: 'Complimentary gift wrapping',
      weight: 1,
      tone: 'ivory',
    },
    {
      id: 'care',
      label: ['Jewellery', 'care'],
      title: 'A jewellery-care session',
      weight: 1,
      tone: 'ivory',
    },
    {
      id: 'viewing',
      label: ['Private', 'viewing'],
      title: 'A private showroom viewing',
      weight: 1,
      tone: 'emerald',
    },
    {
      id: 'styling',
      label: ['Style', 'session'],
      title: 'A personal styling session',
      weight: 1,
      tone: 'ivory',
    },
  ],
};
