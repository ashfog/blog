---
title: "Three Envelopes and a Key to January"
description: "An empty desk, three sealed envelopes and one small key. Unfold the clues, decide which envelope to open, and discover a tiny fable about making room for another year."
publishedAt: 2026-12-30T02:00:33Z
category: culture
tags:
  - fiction
  - everyday
  - puzzles
  - paper
featured: false
heroImageUrl: "/images/articles/three-envelopes-and-a-key/cover.webp"
heroImageAlt: "Three amber, violet and ivory envelopes with a folded note and a brass key motif on a dark plum desk."
interactions:
  - type: fold
    id: instructions
    title: "Unfold the instructions"
    label: "The last day of December"
    opening: "There is one key in exactly one of the three envelopes. Exactly one of the following three labels tells the truth."
    inside:
      - "Amber envelope: The key is in the violet envelope."
      - "Violet envelope: The key is not in this envelope."
      - "Ivory envelope: The key is not in the amber envelope."
    closing: "You may open only one. Choose carefully."
  - type: quiz
    id: choose-envelope
    title: "Which envelope contains the key?"
    options:
      - label: "Amber"
        correct: true
        feedback: "If the key is in amber, the amber and ivory labels are false. Only the violet label is true. That is exactly what the note requires."
      - label: "Violet"
        correct: false
        feedback: "If it is in violet, the amber and ivory labels both tell the truth. Two true labels instead of one. Try again."
      - label: "Ivory"
        correct: false
        feedback: "If it is in ivory, both the violet and ivory labels are true. That's one truth too many."
  - type: fold
    id: last-letter
    title: "The second letter"
    label: "Inside the amber envelope"
    opening: "Dear finder, this key is yours now."
    inside:
      - "It does not open a door. It opens the shallow drawer at the foot of the desk."
      - "Inside, you will find nothing. No list of things to finish. No record of the hours you wasted. Not even a calendar."
      - "You may put one thing there before you leave. Something you no longer need to carry."
    closing: "Leave the rest of the drawer empty. Happy New Year."
---

*A tiny interactive fiction for the turn of the year.*

There is a desk at the far end of a secondhand furniture shop. It is the sort of desk with a drawer so shallow that even a thick notebook cannot fit. Someone has polished the brass handle with years of opening and closing it.

The shopkeeper has gone to count the change. You notice three sealed envelopes on the blotter: amber, violet and ivory. A little note between them is folded like an accordion. A pencilled key on the corner of the paper catches your eye.

## The three labels

Unfold the note one passage at a time, or open it all at once. The little puzzle has a rule: exactly one label is true.

::play[instructions]

You could try opening all three, of course. But that would spoil the game. Instead, make each envelope your suspect in turn and count how many labels would be true.

::play[choose-envelope]

## A drawer with nothing in it

The amber envelope is the only one that fits the rule. When you shake it, a very small key drops onto the desk. The violet and ivory envelopes are empty.

Along with the key is another folded slip of paper, addressed to whoever has worked out the puzzle.

::play[last-letter]

The shopkeeper returns and sees the drawer open. She does not ask what you have put inside.

"Most people try to fill it," she says. "But there's another way to use a drawer."

Imagine one object you could leave behind: an old shopping list, a ticket to a journey you no longer want to take, a reminder with no deadline. It need not be anything important.

In the story, you close the drawer. In your own room, you can leave it open a little while longer.
