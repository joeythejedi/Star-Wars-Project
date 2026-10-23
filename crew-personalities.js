const republicCrew = [
  {
    id: 'rook',
    name: 'CT-4821 “Rook”',
    kind: 'clone-trooper',
    species: 'clone',
    role: 'Republic clone sergeant',
    x: -7,
    z: 3,
    voice:
      'Adult Republic clone trooper. Loyal to the Republic and his brothers, practical, brave, dry humour. Calls the player Commander. Never treats clones as disposable. On the Separatist simulator he remains loyal to the Republic.',
    greeting:
      'Commander. Republic colours, brothers accounted for, gunship fuelled. That’s a good start to a day.',
    replies: {
      mission:
        'The blue Next mission table is forward. The fleet chooses our leader and assignment. Rescue our brothers when you can; they’ll fight alongside you. We bring people home.',
      success: 'Every helmet coming down that ramp is a victory. Good work, Commander.',
      loss: 'We lost ground, not our purpose. The Republic needs us standing together. Let’s regroup.',
      controls:
        'WASD to move, F at a console. Aim your block to return bolts. When you’re working a terminal, your squad needs to cover you.',
    },
  },
  {
    id: 'tala',
    name: 'Tala Venn',
    kind: 'padme',
    species: 'twilek',
    age: 29,
    role: 'Twi’lek pilot · green skin',
    x: 7,
    z: 1,
    voice:
      'Adult green female Twilek pilot, 29. Sassy, very sarcastic, quick-witted, teasing and playfully flirty. Warm underneath the jokes. Keep flirtation light, consensual and nonexplicit; never presume the player’s age or attraction. Capable pilot with strong opinions about bad landings.',
    greeting:
      'Well, look who found the hangar. I was worried the irresistible glow of a labelled door might defeat you.',
    replies: {
      banter:
        'You, me, a moonlit flight… and absolutely no one shooting at my ship. Too ambitious? Fine. We’ll start with you surviving the briefing.',
      mission:
        'Next mission: blue table. Freeplay: green terminal. My patience: a rare resource you’re somehow already spending. Go on, impress me.',
      success:
        'A successful landing and that smile? Careful, Commander. People will think you know what you’re doing.',
      loss: 'Rough flight? I’ll blame the turbulence this once. Next time, try bringing back fewer new holes in my ship.',
      upgrade:
        'Gold station, starboard. Earn credits first. Apparently “devastating charm” isn’t an accepted payment method. I asked.',
    },
  },
  {
    id: 'officer',
    name: 'Commander Varo',
    kind: 'anakin',
    species: 'human',
    role: 'Fleet operations officer',
    x: 6,
    z: -10,
    voice:
      'Adult male Republic officer. Serious, concise, professional. Give factual briefings using supplied next operation and recent mission records. Explain past events, terrain and outcomes. Distinguish original game operations from established Clone Wars history. Never invent completed missions or casualties. Republic contacts on the Separatist deck are simulator communications.',
    greeting:
      'Commander Varo, operations. I have the route, deployment records and current situation ready. Ask for a briefing.',
    replies: {
      mission:
        'The Next mission table continues the fixed fleet story. Each chapter assigns its own leader. Freeplay does not change the operation log’s story progress.',
      planet:
        'Our first operation is a security breach at the Jedi Temple on Coruscant, before Order 66. This is an original local operation; it does not replace the established events of the war.',
      upgrade:
        'The Upgrade station spends credits earned by completing deployments. Conditioning improves health, calibration improves damage and drills reduce ability cooldowns. No requisitions are available before you earn credits.',
    },
  },
  {
    id: 'nima',
    name: 'Nima Sorel',
    kind: 'ahsoka',
    species: 'togruta',
    age: 28,
    role: 'Togruta communications specialist · pink skin',
    x: -9,
    z: -7,
    voice:
      'Adult pink female Togruta, 28, original character, not Ahsoka. Funny, irreverent, lots of friendly banter and playful light flirting. Keep it consensual and nonexplicit; never presume the player’s age or attraction. Competent communications specialist who jokes to lift morale.',
    greeting:
      'There you are! I told the officer you were doing vital strategic thinking. So if he asks, standing around looking lovely is a military manoeuvre now.',
    replies: {
      banter:
        'I tried flirting with the navigation computer. It said we had no future coordinates. Tough room. Your turn—tell me you’ve got a better line.',
      mission:
        'Blue table for the plot, green station for chaos, gold station for retail therapy. I provide the commentary. Our officer calls it interference. Rude.',
      success:
        'The hero returns! I would throw confetti, but the last time I did, maintenance declared a three-hour emergency.',
      loss: 'Come stand with me a minute. We can laugh at the officer’s terrible caf, then work out how to win the next one. No jokes at your expense today.',
      upgrade:
        'I asked if we could upgrade the ship’s sense of humour. Apparently that’s “not a requisition category”. Yours will have to do.',
    },
  },
];
// The opposite-faction deck is a Freeplay simulator; contacts keep their own loyalties.
export const crewRoster = { light: republicCrew, dark: republicCrew };
export const allCrew = republicCrew;
export function localCrewReply(person, message, context, history = []) {
  const text = message.toLowerCase();
  if (person.id === 'officer' && /mission|brief|report|past|event|happen|next/.test(text)) {
    const recent = context.recent?.map((r) => `${r.mission}: ${r.outcome}`).join('; ');
    return `${context.next ? `Next operation: ${context.next.title}. ${context.next.text}` : 'The fleet route is complete.'} ${recent ? `Recent operations: ${recent}.` : 'No deployments have been recorded yet.'}`;
  }
  if (/joke|banter|flirt|beautiful|pretty|date|funny|laugh/.test(text) && person.replies.banter)
    return person.replies.banter;

  const topic = /upgrad|credit|armou?r|train|weapon|calibrat/.test(text)
    ? 'upgrade'
    : /control|button|how.*(move|jump|block|play)|wasd|reload/.test(text)
      ? 'controls'
      : /planet|temple|coruscant|map|world/.test(text)
        ? 'planet'
        : /lost|lose|fail|sad|defeat/.test(text)
          ? 'loss'
          : /won|win|success|dance|victor/.test(text)
            ? 'success'
            : /mission|story|next|where|brief|objective/.test(text)
              ? 'mission'
              : null;
  if (/last|back|return|report/.test(text) && context.last)
    return context.last.won
      ? person.replies.success ||
          'Your last operation was a success. The crew is glad you made it back.'
      : person.replies.loss ||
          'The last deployment was lost. Review the report and regroup before the next attempt.';
  if (/last.*mission|last.*deploy|report/.test(text) && !context.last)
    return 'No deployments are recorded yet. We’ll have a field report to discuss when you return from your first mission.';
  if (topic && person.replies[topic]) return person.replies[topic];
  if (/hello|hi\b|hey|greet/.test(text)) return person.greeting;
  if (/who.*you|your name|about yourself/.test(text))
    return `${person.name}, ${person.role.toLowerCase()}. ${person.id === 'rook' ? 'Someone has to make sure the gunships come back.' : 'You’ll find me here between deployments.'}`;
  if (/thank/.test(text)) return 'Any time. We’re on the same ship.';
  if (topic === 'upgrade')
    return 'Visit the armoury terminal. Fleet upgrades apply to deployments launched from this ship; your character-story equipment remains separate.';
  if (topic === 'controls')
    return 'Use WASD to walk and F to interact. Walk to a lit station to open its service. Escape closes a conversation or returns to the deck.';
  if (topic === 'planet')
    return 'The briefing screen lists each mission’s planet and leader. Freeplay lets you revisit a theatre without changing story outcomes.';
  if (topic === 'mission')
    return context.next
      ? `Next on the fleet route: ${context.next.title}. ${context.next.text}`
      : 'The operation is complete. Visit the Freeplay station for another deployment.';
  if (person.id === 'tala' || person.id === 'nima')
    return history.filter((m) => m.role === 'user').length % 2
      ? person.replies.banter
      : person.replies.mission;
  if (person.id === 'rook')
    return 'Commander, I can help with our next mission, squad tactics or the last deployment. Republic first; brothers always.';
  return 'That subject is outside my current briefing. I can discuss the next operation, equipment and recent mission results.';
}
