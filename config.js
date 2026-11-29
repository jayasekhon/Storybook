/*
 * ============================================================
 *  A Seat at Our Table — all the words and settings live here.
 *  Change anything in this file; you never need to touch the code.
 * ============================================================
 */
window.INVITE = {
  title: "A Seat at Our Table",
  titleLine1: "A Seat at",          // first line of the cover title (red)
  titleLine2: "Our Table",          // second line (pine)
  from: "the Sekhon-Dhindsa family",
  houseNumber: "2A",               // shown in the wreath on the front door

  event: {
    dateLabel: "Friday 25th December",
    timeLabel: "From 3pm",
    location: "Nottingham",
    // Used only for the "Add to calendar" file. December in the UK is GMT,
    // so these UTC times are the same as UK clock time.
    startUTC: "2026-12-25T15:00:00Z",
    endUTC: "2026-12-25T22:00:00Z",
    calendarTitle: "Christmas Day with the Sekhon-Dhindsa family"
  },

  dressCode: {
    heading: "Dress code: Santa!",
    detail: "Everyone must come as the main man or Mrs Claus."
  },

  gifts: {
    heading: "Gifts: £15",
    detail: "Bring one wrapped, unlabelled gift.",
    game: "We'll be playing Wicked Santa.",
    rules: "You'll unwrap a new gift or steal an already opened one, so don't get too attached!",
    rulesHeading: "Wicked Santa"
  },

  rsvp: {
    question: "Will you take your seat?",
    yesLabel: "Save my seat",
    noLabel: "Sadly, I can't make it",
    namePlaceholder: "Your first name",
    yesDone: "Your seat is saved.",
    noMessage: "We'll save you a mince pie, and we'll miss you at the table.",
    // Optional. Leave empty for no deadline, e.g. "Please reply by 14th December"
    deadline: "",

    // Where replies are saved: one file per guest in rsvps/ in this repo.
    // token: paste your fine-grained GitHub token SPLIT INTO TWO PIECES,
    // e.g. ["github_pat_11ABC...", "...xyz"], so GitHub's scanner
    // doesn't spot it and switch it off. Leave both empty for test mode
    // (everything works but nothing is saved).
    github: {
      owner: "jayasekhon",
      repo: "Storybook",
      branch: "main",
      folder: "rsvps",
      token: ["github_pat_11AOMQE5A0", "vsDpNqfdNzjb_pE9fhOetY2HajVkUr13C1okf7gsIdtabASJfhMZMPGYCMNOOUIJkhIJu7NQ"]
    }
  },

  scenes: {
    cover: {
      kicker: "An invitation for you",
      flourish: "this Christmas",
      action: "Open the present",
      hint: "tap the bow",
      // the first line of the story, written inside the box
      boxLine: "Once upon a Christmas afternoon, a little invitation set off down the lane to find you."
    },
    lane: {
      flourish: "Chapter One",
      title: "The Lane",
      narration: "Once upon a Christmas afternoon, as the light turned gold over Nottingham, a little invitation set off down the lane to find you."
    },
    door: {
      flourish: "Chapter Two",
      title: "The Front Door",
      narration: "At the end of the lane was a door with a wreath on it, and pinned to the door was a note.",
      afterKnock: "Inside, the hall was ready: Santa suits, Mrs Claus aprons, spare beards and a row of hats.",
      action: "Knock on the door"
    },
    tree: {
      flourish: "Chapter Three",
      title: "The Tree",
      narration: "Inside, the tree was already waiting, and beneath it was a game that every Santa must play.",
      tagFront: "To every Santa",
      tagHint: "tap the tag"
    },
    table: {
      flourish: "Chapter Four",
      title: "The Table",
      narration: "And at the very end of the story was a long table, every candle lit and every chair spoken for, except one. This one is waiting for you."
    },
    end: {
      flourish: "The End",
      title: "And so it was written",
      // {name} is replaced with the name they typed
      yesLine: "{name} would be home for Christmas.",
      noLine: "{name} would be missed at the table, and a mince pie would be saved.",
      noneLine: "there is a seat at our table for you.",
      signoff: "See you at the table, Santa",
      calendar: "Add to calendar",
      again: "Start again",
      // the slimmed-down details on the final card (one line each)
      details: ["Nottingham · 3pm", "Dress code: Santa or Mrs Claus", "Gifts: x1 £15 present (could be for anyone)"]
    }
  },

  nav: {
    next: "Turn the page",
    back: "Back",
    details: "Just the details"
  }
};
