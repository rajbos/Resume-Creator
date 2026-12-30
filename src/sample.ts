import type { ResumeDocument } from './model'

/** Entirely fictional: example.com and 555-01xx are reserved for made-up data. */
export const sampleDocument = (): ResumeDocument => ({
  app: 'resume-creator',
  version: 1,
  settings: { accent: '#1f4380', font: 'poppins', fontSize: 9.5, spacing: 1, sidebar: 'left' },
  header: { name: 'Alex Voorbeeld', headline: 'Junior Data Analyst', photo: null },
  sections: [
    {
      id: 'contact', type: 'contact', column: 'side', title: 'Personal details',
      items: [
        { id: 'c1', icon: 'person', text: 'Alex Voorbeeld' },
        { id: 'c2', icon: 'email', text: 'alex@example.com' },
        { id: 'c3', icon: 'phone', text: '+1 202 555 0123' },
        { id: 'c4', icon: 'home', text: '1 Sample Street, Exampletown' },
        { id: 'c5', icon: 'birthday', text: '1 January 2000' },
        { id: 'c6', icon: 'link', text: 'example.com/alex' },
      ],
    },
    {
      id: 'skills', type: 'skills', column: 'side', title: 'Skills',
      items: [
        { id: 's1', html: '<p>Spreadsheets</p>', level: 5 },
        { id: 's2', html: '<p>SQL</p>', level: 4 },
        { id: 's3', html: '<p>Python</p>', level: 3 },
      ],
    },
    {
      id: 'hobbies', type: 'list', column: 'side', title: 'Hobbies and interests',
      items: [
        { id: 'h1', html: '<p>Football</p>' },
        { id: 'h2', html: '<p>Running</p>' },
        { id: 'h3', html: '<p>Board games</p>' },
      ],
    },
    {
      id: 'profile', type: 'text', column: 'main', title: 'Profile',
      html: '<p>Motivated graduate who enjoys turning <strong>messy data into clear answers</strong>. Looking for a team where I can apply what I learned and keep growing. <em>Click any text on this page to make it yours.</em></p>',
    },
    {
      id: 'education', type: 'entries', column: 'main', title: 'Education',
      items: [
        { id: 'e1', title: '<p><strong>Business Analytics</strong></p>', subtitle: '<p>Example University, Exampletown</p>', period: 'Sep 2021 – Jul 2025', html: '<p>Final project on forecasting demand for a fictional bakery.</p>' },
        { id: 'e2', title: '<p><strong>Secondary school</strong></p>', subtitle: '<p>Sample College, Exampletown</p>', period: 'Aug 2015 – Jul 2021', html: '' },
      ],
    },
    {
      id: 'work', type: 'entries', column: 'main', title: 'Work experience',
      items: [
        { id: 'w1', title: '<p><strong>Data intern</strong></p>', subtitle: '<p>Acme Example Corp, Exampletown</p>', period: 'Feb 2025 – present', html: '<ul><li><p>Built a weekly sales report that saves <strong>four hours</strong> of manual work</p></li><li><p>Cleaned up customer records together with the support team</p></li></ul>' },
        { id: 'w2', title: '<p><strong>Shelf stocker</strong></p>', subtitle: '<p>Placeholder Supermarket, Exampletown</p>', period: 'Oct 2020 – Jan 2025', html: '' },
      ],
    },
    {
      id: 'memberships', type: 'list', column: 'main', title: 'Memberships',
      items: [
        { id: 'm1', html: '<p>Example Student Association</p>' },
        { id: 'm2', html: '<p>Fictional Society of Analysts</p>' },
      ],
    },
  ],
})
