export const pictures = {
  bell: 'a bell', kite: 'a kite', post: 'a postbox', berries: 'a berry', leaves: 'a leaf', shells: 'a shell',
};
type Picture = keyof typeof pictures;
export type Rung = { clue: string; model: string; answer: number | Picture; other: number | Picture };
export const describeSign = (mark: Rung['answer']) => typeof mark === 'number' ? String(mark) : pictures[mark];

function story(clue: string, answer: Picture, other: Picture, model: string): Rung {
  return { clue, answer, other, model };
}

// One short reading decision on the way up. Each explanation goes back
// to words in the clue. Either ladder is safe to try.
export const stories: Record<string,Rung[]> = {
  home: [
    story('Milo has a letter for Ada. Where can he post it?', 'post','shells',
      'A letter goes in a postbox. Find the slot.'),
    story('Milo pulls a rope. Ding! What made that sound?', 'bell','leaves',
      '“Ding” is the sound of a bell.'),
    story('A shell rolls off the dock. Milo dives after it. What does “it” mean?', 'shells','berries',
      'The shell rolled away. Milo wants his shell back.'),
    story('A toy tugs at the string in Milo’s paw. It is high in the sky. Which toy?', 'kite','bell',
      'Look for a kite. A string holds it as it flies.'),
  ],
  gull: [
    story('Skip packs red fruit for the pups. Which sign shows their snack?', 'berries','kite',
      'The snack is fruit. Pick the red berry.'),
    story('A pup holds a shell. Skip has a bell. What is the pup holding?', 'shells','bell',
      'Read the first sentence. The pup has the shell.'),
    story('Skip puts a note in a box. The post pilot will pick it up. Find the box.', 'post','berries',
      'The pilot collects notes from a postbox.'),
    story('The wind picks up. A toy with a long tail soars above the pups. Find it.', 'kite','shells',
      '“Soars” means flies high. The kite has a tail.'),
  ],
  reef: [
    story('Speck has a shell for his steps. He needs another one. Another what?', 'shells','leaves',
      '“Another one” means one more shell.'),
    story('Speck grabs a shell after a bell rings. Which came first?', 'bell','shells',
      '“After” tells us the bell rang first. Then Speck grabbed the shell.'),
    story('Speck uses a leaf as a boat. A berry rides on top. What is the boat?', 'leaves','berries',
      'The leaf carries the berry. The leaf is the boat.'),
    story('Speck sends a note about the tide. What takes letters at the dock?', 'post','kite',
      'A note is a letter. Find the postbox.'),
  ],
  airfield: [
    story('Tuft folds a green leaf. It glides over the grass. What did he fold?', 'leaves','kite',
      'The first sentence tells us. Tuft folded a leaf.'),
    story('Ada rings a bell so Tuft knows when to hop. What tells him to go?', 'bell','post',
      'The ring is his signal. Look for the bell.'),
    story('Tuft puts a berry on a leaf. He eats the fruit. What is left?', 'leaves','berries',
      'The berry was the fruit. The leaf is still there.'),
    story('Tuft sees a string. At the far end, a toy dips in the wind. Find it.', 'kite','bell',
      'A kite flies on a string in the wind.'),
  ],
  australia: [
    story('Gumnut picks a leaf. He tucks it under his cheek. What is his pillow?', 'leaves','berries',
      '“It” is the leaf he picked. Find the leaf.'),
    story('Tess packs a bell. Gumnut leaves a kite in the tree. What did Tess pack?', 'bell','kite',
      'Look at what Tess did. The bell went in her bag.'),
    story('Tess writes home about the nest. Where can she leave her letter?', 'post','shells',
      'Letters for home can go in the postbox.'),
    story('A bird lifts a berry off a leaf. Which thing flies off with the bird?', 'berries','leaves',
      'The bird lifted the berry. The leaf stays behind.'),
  ],
  cape: [
    story('Flick sees a diamond on a string. Its shadow skims the grass. What is flying?', 'kite','leaves',
      'The string leads up to a kite. Its shadow is on the grass.'),
    story('Ada gives Flick a note to send. Where can Flick post it?', 'post','kite',
      'Look for a box with a slot for letters.'),
    story('A gust lifts a leaf. A berry rolls along the path. Which one flew?', 'leaves','berries',
      'The wind lifted the leaf. The berry stayed on the ground.'),
    story('A bell rings before Ada lifts the kite. Which came first?', 'bell','kite',
      '“Before” puts the bell first. Then the kite goes up.'),
  ],
  fossil: [
    story('Zig finds a shell above a leaf in the cliff. Which is lower?', 'leaves','shells',
      'In the cliff, the shell is higher. So the leaf is lower.'),
    story('Zig picks up a shell. He presses it into the clay. What made the print?', 'shells','leaves',
      '“It” is what Zig picked up. He pressed in the shell.'),
    story('Ding! Zig pulls the rope again. Ding! What rings at the dig?', 'bell','post',
      'Each pull makes a ringing sound. Find the bell.'),
    story('Zig draws a shell for a friend. Where can he post the picture?', 'post','shells',
      'The shell is in the picture. The picture goes in the postbox.'),
  ],
  rail: [
    story('Rusty rings a bell. What tells the ants to get on the train?', 'bell','kite',
      'The ants hear the bell. That tells them to get on the train.'),
    story('A leaf and a berry ride the train. Rusty rolls the fruit off. What rolled?', 'berries','leaves',
      'A berry is a fruit. The leaf is still on the train.'),
    story('Rusty has a card for Ada. Find the box where the mail train picks it up.', 'post','bell',
      'A card can travel by mail. Put it in the postbox.'),
    story('Rain falls. Rusty holds a leaf over a shell. Which keeps the shell dry?', 'leaves','shells',
      'The leaf is on top. It catches the rain.'),
  ],
  star: [
    story('Fern hides a berry under a leaf. She lifts the leaf. What was hidden?', 'berries','leaves',
      'The leaf was the cover. The berry was under it.'),
    story('A toy flies by the moon. Its string reaches Fern’s branch. Find the toy.', 'kite','bell',
      'The string holds a kite up in the sky.'),
    story('A green fan grew on Fern’s tree. It has a stem. What is it?', 'leaves','shells',
      'A leaf grows on a tree. Its stem joins it to the branch.'),
    story('Fern hears a bell after she spots a kite. Which came last?', 'bell','kite',
      'First the kite. Then the bell. “After” puts the bell last.'),
  ],
};
