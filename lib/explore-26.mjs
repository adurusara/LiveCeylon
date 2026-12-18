// Apply to fresh and existing publishing desks. Keep the marker after edits or deletion.
export function addExplore(state) {
  if (state.explore26Added) {
    const original=state.content.events.find(e=>e.id==='explore-26' && e.description?.includes('invites students'));
    if(original) original.targetGroup ??= 'Students';
    return;
  }
  state.explore26Added = true;
  const registrationUrl = 'https://forms.gle/5nfeRGuaKWgiPa6R7';
  if (state.content.events.some(e => e.id === 'explore-26' || e.registrationUrl === registrationUrl)) return;
  state.content.events.push({
    id: 'explore-26',
    targetGroup: 'Students',
    title: 'EXPLORE ’26',
    category: 'science',
    type: 'Research symposium & forum',
    organizer: 'Ananda College Research and Exploration Association (ACREA)',
    date: '', time: '', location: 'Venue TBA',
    status: 'ACREA registration announcement',
    draft: false,
    description: 'What question would you like to investigate? EXPLORE ’26 invites students to present their research and discuss their findings with peers in an inter-school and intra-club research competition. ACREA has announced that registration is open.',
    registrationUrl,
    image: '/assets/images/explore-26.webp',
    programme: [
      'EXPLORIFY ’26 | The accompanying lecture series concluded on 30 September 2026.',
      '2 September 2026 | Unlocking the World of Research',
      '9 September 2026 | Researching in STEM and Natural Science',
      '16 September 2026 | Research in Social Sciences and Management',
      '23 September 2026 | Gathering and Analysing Information',
      '30 September 2026 | Academic Article Writing'
    ].join('\n'),
    lineup: [
      'EXPLORIFY ’26 | September 2026',
      'Dr. Manuja Gunawardana | Department of Electrical Engineering, University of Moratuwa',
      'Mr. Manuja Ariyapperuma | Department of Marketing Management, The Open University of Sri Lanka',
      'Mr. Heshan Alagalla | National Apprentice and Industrial Training Authority'
    ].join('\n'),
    gallery: [
      {image: '/assets/images/explore-26.webp', caption: 'EXPLORE ’26 registration announcement'},
      {image: '/assets/images/explorify-roadmap.jpg', caption: 'EXPLORIFY ’26 lecture dates and topics'},
      {image: '/assets/images/explorify-panel.webp', caption: 'EXPLORIFY ’26 lecture panel'}
    ]
  });
}
