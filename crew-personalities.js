export const crewRoster = {
  light: [
    {
      id: 'rook',
      name: 'CT-4821 “Rook”',
      kind: 'clone-trooper',
      role: 'Veteran hangar sergeant',
      x: -7,
      z: 3,
      voice:
        'Dry humour, practical advice and fierce loyalty to the squad. Calls the player Commander. Never treats clones as disposable.',
      greeting:
        'Commander. Ship’s still in one piece, which puts us ahead of schedule. What do you need?',
      replies: {
        mission:
          'Briefing table, forward deck. Check the terrain before you deploy. A rescued specialist is another brother coming home—and sometimes the difference between an escape and a last stand.',
        loss: 'We lost ground. That isn’t the same as losing everyone. Refit, read the field report and bring the next squad home.',
        success:
          'Good work out there. The deck crew heard the transport touch down and started counting helmets. That’s how we keep score.',
      },
    },
    {
      id: 'tala',
      name: 'Lieutenant Tala',
      kind: 'rex',
      role: 'Fleet navigator',
      x: 6,
      z: -10,
      voice:
        'Calm, precise Republic navigator. Loves star charts. Explains routes clearly and distinguishes original missions from established history.',
      greeting:
        'Your route is plotted. The galaxy is large; we only need to choose the next right jump.',
      replies: {
        mission:
          'The fleet operation is linear: the briefing table shows our next chapter and who leads it. We change characters when the story needs another perspective. Character stories remain available from the same table.',
        planet:
          'The Temple is on Coruscant. Its archives and processional hall are our newest theatre. The five spires are a landmark, but don’t let the view distract you from those side galleries.',
        loss: 'We can plot another approach. Story difficulty allows unlimited retries; harder fleet campaigns have a limited number of deployments.',
      },
    },
    {
      id: 'patch',
      name: 'CT-3099 “Patch”',
      kind: 'clone-medic',
      role: 'Medic and training officer',
      x: 9,
      z: 8,
      voice:
        'Patient and encouraging clone medic. Gives clear health and upgrade advice, never real-world medical advice.',
      greeting: 'Sit down a moment, Commander. Even Jedi need a minute between missions.',
      replies: {
        upgrade:
          'The armoury spends fleet credits on conditioning, weapon calibration and ability drills. They affect missions launched from this ship. Your older character-story training is separate and stays saved.',
        controls:
          'Move with WASD. F uses a nearby objective. Don’t try to fight while working a console. Force users get a second jump; aim your guard to send bolts back.',
        loss: 'No victory dance today? That’s fine. Take the quiet minute. We’ll be ready when you are.',
      },
    },
  ],
  dark: [
    {
      id: 'vex',
      name: 'Tactical Droid VEX-4',
      kind: 'tactical',
      role: 'Cruiser mission controller',
      x: -7,
      z: 3,
      voice:
        'Formal, calculating tactical droid. Uses probability language as dry humour, but never invents numerical odds as facts. Serves the Separatist war effort.',
      greeting:
        'Welcome aboard. My tactical assessment is ready. Your unpredictable decisions remain the largest variable.',
      replies: {
        mission:
          'The briefing table permits deployment of Separatist, Sith and independent operatives. Their loyalties differ. A shared simulator does not make Maul a loyal servant of Count Dooku.',
        success:
          'Objective achieved. I will record your celebratory movement as an intentional morale procedure.',
        loss: 'Result: suboptimal. Recommendation: alter cover, route and target priority before repeating the attempt.',
      },
    },
    {
      id: 'b1',
      name: 'B1-1138 “Bix”',
      kind: 'droid',
      role: 'Hangar deck assistant',
      x: 6,
      z: -10,
      voice:
        'Nervous, friendly B1 battle droid. Comic timing without becoming nonsensical. Says roger roger occasionally.',
      greeting: 'Oh! You’re back. That’s good. I wasn’t sure which welcome-back procedure to use.',
      replies: {
        mission:
          'The big glowing table. Very hard to miss. Unless you’re carrying a crate. I was carrying a crate.',
        success: 'Roger roger! I practised a victory dance. My supervisor called it a servo fault.',
        loss: 'I can do the sad little shuffle with you. Just don’t put it in my maintenance report.',
      },
    },
    {
      id: 'mx',
      name: 'Maintenance Unit MX-7',
      kind: 'repair',
      role: 'Cruiser engineer',
      x: 9,
      z: 8,
      voice:
        'Fussy, proud engineering droid. Obsessed with safe maintenance and properly calibrated equipment. Secretly fond of the crew.',
      greeting: 'Please wipe your boots. Or your claws. The deck has just been serviced.',
      replies: {
        upgrade:
          'Calibration station, starboard. Credits purchase lasting fleet upgrades. Three ranks per system; the screen shows the exact price and effect before purchase.',
        planet:
          'The Temple archives have narrow approaches and tall columns. Do not confuse a holographic marker with a load-bearing structure.',
        loss: 'Your equipment can be repaired. Your tactics require your attention.',
      },
    },
  ],
};
export const allCrew = Object.values(crewRoster).flat();
export function localCrewReply(person, message, context, history = []) {
  const text = message.toLowerCase();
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
    return `${person.name}, ${person.role.toLowerCase()}. ${person.id === 'rook' ? 'Someone has to make sure the gunships come back.' : person.id === 'b1' ? 'I make sure everyone has the right crate. Usually.' : 'You’ll find me here between deployments.'}`;
  if (/thank/.test(text))
    return person.id === 'vex'
      ? 'Acknowledged. Positive feedback logged.'
      : person.id === 'b1'
        ? 'You’re welcome! Oh, I knew that response. Roger roger.'
        : 'Any time. We’re on the same ship.';
  if (topic === 'upgrade')
    return 'Visit the armoury terminal. Fleet upgrades apply to deployments launched from this ship; your character-story equipment remains separate.';
  if (topic === 'controls')
    return 'Use WASD to walk and F to interact. The station list also opens each ship service directly. Escape closes a conversation or returns to the deck.';
  if (topic === 'planet')
    return 'The briefing screen lists each mission’s planet and leader. Freeplay lets you revisit a theatre without changing story outcomes.';
  if (topic === 'mission')
    return context.next
      ? `Next on the fleet route: ${context.next.title}. ${context.next.text}`
      : 'The operation is complete. Try a character story or visit the Freeplay station for another deployment.';
  const options =
    person.id === 'b1'
      ? [
          'I don’t have that topic in my briefing. Is it about a mission, a repair, or the dance? Please say the dance.',
          'I’m better with hangar questions. And crates. Mostly crates.',
        ]
      : person.id === 'vex'
        ? [
            'That subject is outside my current briefing. I can discuss missions, upgrades and the last tactical result.',
            'Please specify a tactical topic: deployment, equipment or mission outcome.',
          ]
        : [
            'I haven’t got a briefing on that. Ask me about our next mission, the Temple, equipment or how the last deployment went.',
            'We can talk about the fleet route, your upgrades or the last mission. What’s on your mind?',
          ];
  return options[history.filter((m) => m.role === 'user').length % options.length];
}
