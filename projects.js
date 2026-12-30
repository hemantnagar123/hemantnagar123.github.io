// Every project on the site. To add one, copy a block and change it. The list, the order and the picture follow by themselves.
//   name     the big title
//   text     one or two short sentences
//   facts    a few rows: what it is about, and the proof. Only numbers that can be shown again
//   page     the id of its page on this site, with the year it was made, or
//   link     an address, if it has no page here
//   open     the words on the button to its page
//   site     the address of the live website, if there is one
//   code     the address of its code
//   picture  atlas, branch, redis, shell, voices or cells, or the name of a PNG with a bright shape on a black background.
//            Leave it out and the first letter of the name is used.
//   kanji    a few Japanese characters for its page, if you like
// The kanji mean: full-text search, first contribution, going back in time, interactive terminal, simultaneous interpreting, cell separation.
const projects = [
  { name: 'Atlas', kanji: '全文検索', page: 'atlas', year: 2026, picture: 'atlas',
    text: 'A search engine for documentation that works offline. It crawls a site, builds its own index and searches it from the terminal.',
    facts: [['Speed', '0.17 ms a search on 513 real pages. SQLite takes 0.60 ms.'], ['Quality', '0.440 on the public Cranfield test, against 0.436 for SQLite.'], ['Safety', '16,657 damaged index files, and none of them crashed it.'], ['Built with', 'Go, standard library only']],
    open: 'Try Atlas in your browser', code: 'https://github.com/hemantnagar123/atlas' },
  { name: 'First PR Finder', kanji: '初回貢献', page: 'finder', year: 2026, picture: 'branch',
    text: 'A website that finds open-source issues nobody has taken yet, in projects that reply to newcomers.',
    facts: [['Size', '39,521 beginner issues in 7 languages. 22,962 of them were free on 30 December 2026.'], ['Quality', 'I checked 120 issues that it called free, and 109 really were.'], ['Docs', 'Answers questions about a project from its docs. The search found the right section for 88 of 100 test questions.'], ['Built with', 'Go, Postgres with pgvector, and GitHub Actions']],
    open: 'Try its rules in your browser', site: 'https://first-pr-finder.onrender.com', code: 'https://github.com/hemantnagar123/first-pr-finder' },
  { name: 'Redis, rewound', kanji: '時間遡行', page: 'redis', year: 2026, picture: 'redis',
    text: 'A Redis-compatible database that can go back to an earlier moment and bring a deleted key with it.',
    facts: [['Size', '71 commands, replication, transactions and a job queue. Works with redis-cli.'], ['Speed', 'More than 100,000 SETs per second with pipelining, on my laptop.'], ['Safety', 'Killed 25 times while rewriting its log. No confirmed write was lost.'], ['Built with', 'Go, standard library only, and Docker']],
    open: 'Rewind it in your browser', code: 'https://github.com/hemantnagar123/Redis_in_golang' },
  { name: 'Shell', kanji: '対話端末', page: 'shell', year: 2026, picture: 'shell',
    text: 'A command-line shell that reads every key itself, one byte at a time.',
    facts: [['Runs', 'Pipes, redirection, background jobs, variables and quotes.'], ['Editing', 'Its own line editor, history and Tab completion, without readline.'], ['Safety', '390,194 random lines from Go’s fuzz test, and no crash.'], ['Built with', 'Go']],
    open: 'Use the shell in your browser', code: 'https://github.com/hemantnagar123/go-systems-shell' },
  { name: 'Live translation', kanji: '同時通訳', page: 'translation', year: 2026, picture: 'voices',
    text: 'A 3-billion-parameter model that listens to Hindi and speaks English while you’re still talking.',
    facts: [['Quality', 'From 30.8 to 47.3 BLEU on 415 clips of people it had never heard.'], ['Delay', 'Down from 3.9 to 3.0 seconds behind the speaker.'], ['Team', 'Eight of us. 6th of 23 teams at Inter IIT Tech Meet 15.0.'], ['Built with', 'Python, PyTorch, LoRA and GRPO']],
    open: 'Watch it translate', code: 'https://github.com/HutanshSharma/Streaming-hindi-english-s2st' },
  { name: 'Cellophane', kanji: '細胞分離', page: 'cellophane', year: 2026, picture: 'cells',
    text: 'Separates cells that overlap under a microscope, including the part hidden under a neighbour.',
    facts: [['Quality', 'Dice score from 88.69 to 92.65 with our variant, on 453 test photos.'], ['Weight', '46 million weights instead of 101 million.'], ['Team', 'A course project with Himanshu Gill and Deepesh Sonkar.'], ['Built with', 'Python, PyTorch and Mask2Former']],
    open: 'See how it works', code: 'https://github.com/hemantnagar123/cellophane' },
];
