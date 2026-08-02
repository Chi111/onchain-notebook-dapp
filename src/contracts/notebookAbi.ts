export const notebookAbi = [
  {
    type: "function",
    name: "MAX_TITLE_BYTES",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "MAX_CONTENT_BYTES",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "createNote",
    stateMutability: "nonpayable",
    inputs: [
      { name: "title", type: "string" },
      { name: "content", type: "string" },
    ],
    outputs: [{ name: "noteId", type: "uint256" }],
  },
  {
    type: "function",
    name: "updateNote",
    stateMutability: "nonpayable",
    inputs: [
      { name: "noteId", type: "uint256" },
      { name: "title", type: "string" },
      { name: "content", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "deleteNote",
    stateMutability: "nonpayable",
    inputs: [{ name: "noteId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "noteCount",
    stateMutability: "view",
    inputs: [{ name: "author", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "getNote",
    stateMutability: "view",
    inputs: [{ name: "noteId", type: "uint256" }],
    outputs: [
      {
        name: "note",
        type: "tuple",
        components: [
          { name: "id", type: "uint256" },
          { name: "author", type: "address" },
          { name: "title", type: "string" },
          { name: "content", type: "string" },
          { name: "createdAt", type: "uint64" },
          { name: "updatedAt", type: "uint64" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "getNotes",
    stateMutability: "view",
    inputs: [
      { name: "author", type: "address" },
      { name: "offset", type: "uint256" },
      { name: "limit", type: "uint256" },
    ],
    outputs: [
      {
        name: "notes",
        type: "tuple[]",
        components: [
          { name: "id", type: "uint256" },
          { name: "author", type: "address" },
          { name: "title", type: "string" },
          { name: "content", type: "string" },
          { name: "createdAt", type: "uint64" },
          { name: "updatedAt", type: "uint64" },
        ],
      },
    ],
  },
  {
    type: "event",
    name: "NoteCreated",
    anonymous: false,
    inputs: [
      { name: "noteId", type: "uint256", indexed: true },
      { name: "author", type: "address", indexed: true },
      { name: "createdAt", type: "uint64", indexed: false },
    ],
  },
  {
    type: "event",
    name: "NoteUpdated",
    anonymous: false,
    inputs: [
      { name: "noteId", type: "uint256", indexed: true },
      { name: "author", type: "address", indexed: true },
      { name: "updatedAt", type: "uint64", indexed: false },
    ],
  },
  {
    type: "event",
    name: "NoteDeleted",
    anonymous: false,
    inputs: [
      { name: "noteId", type: "uint256", indexed: true },
      { name: "author", type: "address", indexed: true },
    ],
  },
  {
    type: "error",
    name: "EmptyTitle",
    inputs: [],
  },
  {
    type: "error",
    name: "TitleTooLong",
    inputs: [
      { name: "actual", type: "uint256" },
      { name: "maximum", type: "uint256" },
    ],
  },
  {
    type: "error",
    name: "ContentTooLong",
    inputs: [
      { name: "actual", type: "uint256" },
      { name: "maximum", type: "uint256" },
    ],
  },
  {
    type: "error",
    name: "NoteNotFound",
    inputs: [{ name: "noteId", type: "uint256" }],
  },
  {
    type: "error",
    name: "NotNoteAuthor",
    inputs: [
      { name: "noteId", type: "uint256" },
      { name: "caller", type: "address" },
    ],
  },
] as const;
