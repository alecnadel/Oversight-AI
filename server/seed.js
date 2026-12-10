// Seed data for the Oversight-AI prototype.
// One deterministic snapshot so the dashboard tells a coherent cost-savings story.

export const SEED_VERSION = 3;

export const TOOLS = {
  chatgpt: { id: 'chatgpt', name: 'ChatGPT', vendor: 'OpenAI', category: 'Assistant', color: '#10a37f' },
  claude: { id: 'claude', name: 'Claude', vendor: 'Anthropic', category: 'Assistant', color: '#d97757' },
  copilot: { id: 'copilot', name: 'Microsoft 365 Copilot', vendor: 'Microsoft', category: 'Productivity', color: '#0f6cbd' },
  gemini: { id: 'gemini', name: 'Gemini', vendor: 'Google', category: 'Assistant', color: '#4285f4' },
  cursor: { id: 'cursor', name: 'Cursor', vendor: 'Anysphere', category: 'Engineering', color: '#1e293b' },
  midjourney: { id: 'midjourney', name: 'Midjourney', vendor: 'Midjourney', category: 'Design', color: '#6366f1' },
  perplexity: { id: 'perplexity', name: 'Perplexity', vendor: 'Perplexity', category: 'Research', color: '#20808d' },
  grammarly: { id: 'grammarly', name: 'Grammarly', vendor: 'Grammarly', category: 'Writing', color: '#15b88a' },
  notionai: { id: 'notionai', name: 'Notion AI', vendor: 'Notion', category: 'Productivity', color: '#334155' },
  githubcopilot: { id: 'githubcopilot', name: 'GitHub Copilot', vendor: 'GitHub', category: 'Engineering', color: '#6e40c9' },
};

const CLIENTS = [
  {
    id: 'cl_law',
    name: 'Harbour Legal',
    industry: 'Legal services',
    employees: 24,
    budget: 900,
    contact: 'Priya Raman',
    contactRole: 'Operations Manager',
    joined: '2025-02-14',
  },
  {
    id: 'cl_mkt',
    name: 'Kōwhai Marketing',
    industry: 'Marketing agency',
    employees: 18,
    budget: 560,
    contact: 'Tom Whitfield',
    contactRole: 'Managing Director',
    joined: '2025-05-02',
  },
  {
    id: 'cl_log',
    name: 'Tāwhiri Logistics',
    industry: 'Freight & logistics',
    employees: 62,
    budget: 1700,
    contact: 'Marcus Lee',
    contactRole: 'IT Lead',
    joined: '2024-11-20',
  },
  {
    id: 'cl_health',
    name: 'Bloom Dental Group',
    industry: 'Healthcare',
    employees: 35,
    budget: 640,
    contact: 'Ana Silva',
    contactRole: 'Practice Manager',
    joined: '2025-08-11',
  },
];

// clientId, toolId, plan, seats, unitCost, creditsIncluded, creditsUsed, valueScore, lastActiveDays, renewalInDays
const SUBSCRIPTIONS = [
  ['cl_law', 'claude', 'Team', 8, 30, 4000, 3300, 86, 1, 19, 'Priya Raman'],
  ['cl_law', 'chatgpt', 'Team', 6, 25, 3600, 900, 54, 12, 26, 'Priya Raman'],
  ['cl_law', 'copilot', 'M365 Copilot', 8, 37, 2400, 410, 41, 21, 8, 'Daniel Cho'],
  ['cl_law', 'grammarly', 'Business', 5, 15, 2000, 1600, 78, 2, 41, 'Priya Raman'],
  ['cl_law', 'perplexity', 'Pro', 3, 20, 1500, 180, 32, 34, 4, 'Daniel Cho'],

  ['cl_mkt', 'chatgpt', 'Plus', 7, 20, 4200, 3600, 82, 1, 12, 'Tom Whitfield'],
  ['cl_mkt', 'midjourney', 'Standard', 4, 30, 1200, 1050, 74, 3, 5, 'Ana Silva'],
  ['cl_mkt', 'claude', 'Pro', 3, 20, 1500, 240, 38, 27, 22, 'Tom Whitfield'],
  ['cl_mkt', 'notionai', 'Business', 9, 10, 1800, 620, 48, 9, 33, 'Hana Reid'],
  ['cl_mkt', 'grammarly', 'Business', 6, 15, 2400, 2100, 71, 4, 17, 'Hana Reid'],

  ['cl_log', 'copilot', 'M365 Copilot', 24, 37, 7200, 2900, 57, 14, 30, 'Marcus Lee'],
  ['cl_log', 'chatgpt', 'Team', 12, 25, 7200, 6100, 79, 1, 9, 'Marcus Lee'],
  ['cl_log', 'gemini', 'Business', 10, 22, 3000, 480, 35, 25, 3, 'Marcus Lee'],
  ['cl_log', 'cursor', 'Business', 4, 20, 2000, 1850, 91, 1, 24, 'Wei Zhang'],
  ['cl_log', 'githubcopilot', 'Business', 4, 19, 1600, 1450, 88, 2, 38, 'Wei Zhang'],

  ['cl_health', 'chatgpt', 'Team', 10, 25, 6000, 1200, 44, 18, 15, 'Ana Silva'],
  ['cl_health', 'claude', 'Pro', 4, 20, 2000, 1700, 80, 2, 27, 'Ana Silva'],
  ['cl_health', 'notionai', 'Business', 6, 10, 1200, 210, 30, 31, 20, 'Owen Patel'],
  ['cl_health', 'grammarly', 'Business', 12, 15, 4800, 3900, 75, 3, 11, 'Owen Patel'],
];

const FIRST_NAMES = [
  'Aroha', 'Ben', 'Camille', 'Daniel', 'Elena', 'Fiona', 'George', 'Hana', 'Isaac', 'Jade',
  'Kiri', 'Liam', 'Maya', 'Nikhil', 'Olivia', 'Priya', 'Quinn', 'Ravi', 'Sofia', 'Tama',
  'Uma', 'Vikram', 'Wei', 'Xena', 'Yusuf', 'Zara', 'Amelia', 'Blake', 'Chloe', 'Dev',
  'Emma', 'Finn', 'Grace', 'Hugo', 'Isla', 'Jack', 'Kavya', 'Lucas', 'Mia', 'Noah',
];

const LAST_NAMES = [
  'Anderson', 'Bell', 'Chen', 'Doyle', 'Evans', 'Fraser', 'Gill', 'Hughes', 'Iyer', 'Jones',
  'Kaur', 'Lee', 'Morgan', 'Ncube', 'O’Brien', 'Patel', 'Quinn', 'Reid', 'Silva', 'Taylor',
  'Ulrich', 'Vance', 'Wang', 'Xu', 'Young', 'Zhang', 'Armstrong', 'Brooks', 'Clarke', 'Duncan',
];

let rngState = 20261210;
function rnd() {
  rngState = (rngState * 1103515245 + 12345) % 2147483648;
  return rngState / 2147483648;
}

function isoDaysFromNow(days) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeSeats(sub, client, index) {
  const seats = [];
  const util = sub.creditsIncluded ? sub.creditsUsed / sub.creditsIncluded : 0;
  const idleShare = util < 0.3 ? 0.35 : util < 0.5 ? 0.15 : 0.05;

  for (let i = 0; i < sub.seats; i += 1) {
    const first = FIRST_NAMES[(index * 7 + i * 3) % FIRST_NAMES.length];
    const last = LAST_NAMES[(index * 5 + i * 11) % LAST_NAMES.length];
    const isIdle = rnd() < idleShare;
    const lastActiveDays = isIdle ? 22 + Math.floor(rnd() * 38) : Math.floor(rnd() * 18);
    const share = sub.seats ? sub.creditsUsed / sub.seats : 0;
    const creditsUsed = Math.round(share * (isIdle ? 0.25 + rnd() * 0.3 : 0.7 + rnd() * 0.7));
    seats.push({
      id: `${sub.id}_seat_${i + 1}`,
      subscriptionId: sub.id,
      clientId: client.id,
      toolId: sub.toolId,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, '')}@${client.name
        .toLowerCase()
        .replace(/[^a-z]/g, '')
        .slice(0, 12)}.co.nz`,
      role: i === 0 ? 'Owner' : i === 1 ? 'Admin' : 'Member',
      monthlyCost: sub.unitCost,
      creditsUsed,
      lastActiveDays,
    });
  }
  return seats;
}

export function buildSeed() {
  const tools = Object.values(TOOLS);
  const clients = CLIENTS.map((c) => ({ ...c }));
  const seats = [];
  const subscriptions = SUBSCRIPTIONS.map((row, index) => {
    const [clientId, toolId, plan, seatCount, unitCost, creditsIncluded, creditsUsed, valueScore, lastActiveDays, renewalInDays, owner] = row;
    const client = clients.find((c) => c.id === clientId);
    const sub = {
      id: `sub_${String(index + 1).padStart(2, '0')}`,
      clientId,
      toolId,
      plan,
      seats: seatCount,
      unitCost,
      monthlyCost: seatCount * unitCost,
      creditsIncluded,
      creditsUsed,
      valueScore,
      lastActiveDays,
      renewalDate: isoDaysFromNow(renewalInDays),
      owner,
      status: 'active',
    };
    seats.push(...makeSeats(sub, client, index));
    return sub;
  });

  // 6 months of spend history per client, settling on the current monthly total.
  const spendHistory = [];
  const monthsBack = 5;
  const shape = [0.82, 0.87, 0.91, 0.95, 0.98, 1];
  clients.forEach((client, ci) => {
    const current = subscriptions
      .filter((s) => s.clientId === client.id)
      .reduce((sum, s) => sum + s.monthlyCost, 0);
    for (let i = 0; i <= monthsBack; i += 1) {
      const d = new Date();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() - (monthsBack - i));
      const jitter = i === monthsBack ? 1 : 0.97 + ((ci * 7 + i * 13) % 7) / 100;
      spendHistory.push({
        clientId: client.id,
        month: d.toISOString().slice(0, 7),
        spend: Math.round(current * shape[i] * jitter),
        budget: client.budget,
      });
    }
  });

  const alerts = [
    {
      id: 'al_01',
      clientId: 'cl_log',
      subscriptionId: 'sub_11',
      severity: 'critical',
      type: 'Budget',
      title: 'Tāwhiri Logistics is at 92% of its AI budget',
      detail: 'NZD 1,564 of the NZD 1,700 monthly budget is committed with 21 days left in the cycle. Two subscriptions hold idle seats.',
      status: 'open',
      createdAt: isoDaysFromNow(-1),
    },
    {
      id: 'al_02',
      clientId: 'cl_mkt',
      subscriptionId: 'sub_07',
      severity: 'warning',
      type: 'Renewal',
      title: 'Midjourney Standard renews in 5 days',
      detail: '4 seats at NZD 30/mo. Utilisation is healthy (88%) but one seat has been unused for 24 days.',
      status: 'open',
      createdAt: isoDaysFromNow(-2),
    },
    {
      id: 'al_03',
      clientId: 'cl_law',
      subscriptionId: 'sub_03',
      severity: 'warning',
      type: 'Idle seats',
      title: 'Idle seats are stacking up at Harbour Legal',
      detail: 'Microsoft 365 Copilot and Perplexity Pro hold most of the dormant licences. Reclaiming them is the fastest saving this cycle.',
      status: 'open',
      createdAt: isoDaysFromNow(-3),
    },
    {
      id: 'al_04',
      clientId: 'cl_log',
      subscriptionId: 'sub_13',
      severity: 'critical',
      type: 'Overlap',
      title: 'Three general assistants in one team',
      detail: 'ChatGPT, Microsoft 365 Copilot and Gemini overlap at Tāwhiri Logistics. Gemini Business has 16% utilisation and a trial ending in 3 days.',
      status: 'open',
      createdAt: isoDaysFromNow(-1),
    },
    {
      id: 'al_05',
      clientId: 'cl_log',
      subscriptionId: 'sub_14',
      severity: 'info',
      type: 'Credits',
      title: 'Cursor credits are nearly exhausted',
      detail: '93% of included credits used. Either expand the plan or wait for the cycle reset — no action needed today.',
      status: 'acknowledged',
      createdAt: isoDaysFromNow(-4),
    },
    {
      id: 'al_06',
      clientId: 'cl_law',
      subscriptionId: 'sub_05',
      severity: 'warning',
      type: 'Low value',
      title: 'Perplexity Pro is delivering low value',
      detail: 'Value score 32/100 with 12% utilisation across 3 seats. No seat has been active in 30+ days.',
      status: 'open',
      createdAt: isoDaysFromNow(-5),
    },
    {
      id: 'al_07',
      clientId: 'cl_health',
      subscriptionId: 'sub_18',
      severity: 'info',
      type: 'Idle seats',
      title: 'Notion AI unused at Bloom Dental Group',
      detail: '210 of 1,200 credits used, last activity 31 days ago. Candidate for cancellation at renewal.',
      status: 'resolved',
      createdAt: isoDaysFromNow(-9),
    },
  ];

  const approvals = [
    {
      id: 'ap_01',
      clientId: 'cl_law',
      requester: 'Daniel Cho',
      requesterRole: 'Knowledge lawyer',
      type: 'Add tool',
      toolId: 'cursor',
      toolName: 'Cursor Business',
      seats: 3,
      monthlyCost: 60,
      justification: 'Two litigators and I are writing in VS Code with no assistant. Claude covers drafting, but inline code help would save ~3 hours a week on document automation.',
      status: 'pending',
      createdAt: isoDaysFromNow(-1),
    },
    {
      id: 'ap_02',
      clientId: 'cl_mkt',
      requester: 'Tom Whitfield',
      requesterRole: 'Managing Director',
      type: 'Add seats',
      toolId: 'chatgpt',
      toolName: 'ChatGPT Plus',
      seats: 4,
      monthlyCost: 80,
      justification: 'Four new account managers joined this month and share a login. Utilisation on existing seats is already 86%.',
      status: 'pending',
      createdAt: isoDaysFromNow(-2),
    },
    {
      id: 'ap_03',
      clientId: 'cl_mkt',
      requester: 'Ana Silva',
      requesterRole: 'Creative lead',
      type: 'Credit top-up',
      toolId: 'midjourney',
      toolName: 'Midjourney Standard',
      seats: 0,
      monthlyCost: 40,
      justification: 'Client campaign needs 500 extra fast-hours before the 14 December pitch. One-off top-up, not a plan change.',
      status: 'pending',
      createdAt: isoDaysFromNow(-1),
    },
    {
      id: 'ap_04',
      clientId: 'cl_log',
      requester: 'Marcus Lee',
      requesterRole: 'IT Lead',
      type: 'Upgrade',
      toolId: 'claude',
      toolName: 'Claude Team',
      seats: 10,
      monthlyCost: 150,
      justification: 'Claims team wants Claude for policy review. We already pay for ChatGPT and Copilot for the same team — worth challenging before approving.',
      status: 'pending',
      createdAt: isoDaysFromNow(-3),
    },
    {
      id: 'ap_05',
      clientId: 'cl_mkt',
      requester: 'Hana Reid',
      requesterRole: 'Designer',
      type: 'Add seats',
      toolId: 'midjourney',
      toolName: 'Midjourney Standard',
      seats: 2,
      monthlyCost: 60,
      justification: 'Two extra design seats for the summer campaign.',
      status: 'declined',
      createdAt: isoDaysFromNow(-12),
      decidedAt: isoDaysFromNow(-10),
      decisionNote: 'Declined — 1 of the 4 existing seats has been idle for 24 days. Reassign that seat first.',
    },
    {
      id: 'ap_06',
      clientId: 'cl_health',
      requester: 'Owen Patel',
      requesterRole: 'Practice administrator',
      type: 'Add seats',
      toolId: 'grammarly',
      toolName: 'Grammarly Business',
      seats: 2,
      monthlyCost: 30,
      justification: 'Reception team writes most patient comms and is over the shared seat limit.',
      status: 'approved',
      createdAt: isoDaysFromNow(-18),
      decidedAt: isoDaysFromNow(-16),
      decisionNote: 'Approved — utilisation on the existing 12 seats is 81%.',
    },
  ];

  return {
    seedVersion: SEED_VERSION,
    clients,
    tools,
    subscriptions,
    seats,
    spendHistory,
    alerts,
    approvals,
    seededAt: new Date().toISOString(),
  };
}
