/**
 * SAMPLE DATA. These are NOT real AKTU question papers.
 *
 * These are made-up practice papers written in the AKTU BCS301 style
 * (70 marks: Section A 7 x 2, Section B 3 of 5 x 7, Section C 5 x (a or b) x 7),
 * so the app and backtesting can be tried without real PDFs.
 *
 * Each entry: [section marks, question text]
 */
export const SAMPLE_PAPERS = [
  {
    year: 2021,
    session: '2020-21',
    questions: [
      // Section A (2 marks each)
      [2, 'Define asymptotic notations. Explain Big O with an example.'],
      [2, 'What is a sparse matrix? Give one example.'],
      [2, 'Differentiate between stack and queue.'],
      [2, 'What is hashing? Name any two hash functions.'],
      [2, 'Define a complete binary tree.'],
      [2, 'Write the conditions for overflow and underflow in a circular queue.'],
      [2, 'What is a spanning tree?'],
      // Section B (7 marks each)
      [7, 'Write an algorithm to insert and delete a node in a doubly linked list.'],
      [7, 'Convert the infix expression (A+B)*C-D/E into postfix form using stack.'],
      [7, 'Explain quick sort with an example and find its time complexity.'],
      [7, 'Construct an AVL tree by inserting the keys 50, 20, 60, 10, 8, 15, 32, 46, 11, 48.'],
      [7, "Find the minimum spanning tree of the given graph using Kruskal's algorithm."],
      // Section C (7 marks each)
      [7, 'Derive the address formula for an element of a 2D array stored in row major and column major order.'],
      [7, 'Write a C program to add two polynomials using a linked list.'],
      [7, 'Write a recursive solution for Tower of Hanoi and trace it for 3 disks.'],
      [7, 'Explain priority queue and its array implementation.'],
      [7, 'Explain collision resolution techniques: linear probing and chaining.'],
      [7, 'Sort the following numbers using merge sort: 38, 27, 43, 3, 9, 82, 10.'],
      [7, 'Explain BFS and DFS traversal of a graph with an example.'],
      [7, "Explain Dijkstra's shortest path algorithm with an example."],
      [7, 'Construct a binary tree from the given inorder and preorder traversal.'],
      [7, 'Insert the keys 10, 20, 30, 40, 50, 60 into a B-tree of order 3.'],
    ],
  },
  {
    year: 2022,
    session: '2021-22',
    questions: [
      [2, 'Explain time-space trade off with an example.'],
      [2, 'What is an abstract data type?'],
      [2, 'Evaluate the postfix expression 6 2 3 + - 3 8 2 / + *.'],
      [2, 'What is a deque?'],
      [2, 'Define the degree of vertex in a directed graph.'],
      [2, 'What is a threaded binary tree?'],
      [2, 'Write any two applications of binary search tree.'],
      [7, 'Write an algorithm to reverse a singly linked list.'],
      [7, 'Convert the infix expression A+(B*C-(D/E^F)*G)*H to postfix.'],
      [7, 'Explain heap sort and sort 15, 5, 20, 1, 17, 10, 30.'],
      [7, 'Explain the various asymptotic notations with graphs.'],
      [7, "Find the minimum spanning tree using Prim's algorithm for the given graph."],
      [7, 'Write short notes on sparse matrices and their triplet representation.'],
      [7, 'Explain circular linked list and write a function to insert at the end.'],
      [7, 'What is recursion? Explain tail recursion with the Fibonacci series.'],
      [7, 'Implement a circular queue using an array.'],
      [7, 'Explain binary search and find its time complexity.'],
      [7, 'Explain hashing with the division method and quadratic probing.'],
      [7, 'Explain adjacency matrix and adjacency list representation of a graph.'],
      [7, 'Apply Warshall algorithm to find the transitive closure of the given graph.'],
      [7, 'Construct an AVL tree for the months of the year and show all rotations.'],
      [7, 'Insert 45, 15, 79, 90, 10, 55, 12, 20, 50 into a binary search tree and delete 45.'],
    ],
  },
  {
    year: 2023,
    session: '2022-23',
    questions: [
      [2, 'Define Big O notation.'],
      [2, 'Find the address of A[3][4] in row major order, base address 1000, 4 bytes per element.'],
      [2, 'List two applications of stack.'],
      [2, 'What is a collision in hashing?'],
      [2, 'Write inorder, preorder and postorder traversal of the given tree.'],
      [2, 'What is a priority queue?'],
      [2, 'Define a min heap.'],
      [7, 'Write an algorithm for insertion and deletion in a doubly linked list.'],
      [7, 'Convert the infix expression to prefix and postfix: (A-B/C)*(A/K-L).'],
      [7, 'Explain insertion sort and quick sort and compare their complexity.'],
      [7, 'Explain Huffman coding and build the Huffman tree for the given frequencies.'],
      [7, "Explain Dijkstra's algorithm and find the shortest path from source A."],
      [7, 'Explain different asymptotic notations and the time complexity of an algorithm.'],
      [7, 'Write a program to represent and add two polynomials using a linked list.'],
      [7, 'Solve Tower of Hanoi for 4 disks using recursion.'],
      [7, 'Explain the linked implementation of a queue.'],
      [7, 'Explain radix sort with an example.'],
      [7, 'Explain open addressing and double hashing for collision resolution.'],
      [7, 'Write the DFS and BFS of the given graph starting from vertex A.'],
      [7, "Find the minimum spanning tree using Kruskal's algorithm."],
      [7, 'Construct the binary tree from the following traversal: inorder and postorder.'],
      [7, 'Construct an AVL tree for the keys 21, 26, 30, 9, 4, 14, 28, 18, 15, 10, 2, 3, 7.'],
    ],
  },
  {
    year: 2024,
    session: '2023-24',
    questions: [
      [2, 'Define the time complexity of an algorithm.'],
      [2, 'What is a sparse matrix?'],
      [2, 'Write the conditions for stack overflow and underflow.'],
      [2, 'Define linear probing.'],
      [2, 'What is an extended binary tree?'],
      [2, 'What is a double ended queue?'],
      [2, 'Define a spanning tree with an example.'],
      [7, 'Write an algorithm to delete a node from a circular linked list.'],
      [7, 'Convert the following infix expression into postfix using a stack: A*(B+C)/D-E.'],
      [7, 'Explain quick sort and sort the elements 25, 57, 48, 37, 12, 92, 86, 33.'],
      [7, 'Explain Big O, omega and theta asymptotic notations.'],
      [7, "Apply Prim's algorithm to find the minimum spanning tree of the given graph."],
      [7, 'Derive the index formula of a 3D array in row major order.'],
      [7, 'Write an algorithm to insert a node at a given position in a singly linked list.'],
      [7, 'Explain recursion and its removal using a stack. Use factorial as example.'],
      [7, 'Explain circular queue with its insertion and deletion algorithms.'],
      [7, 'Explain merge sort and find its time complexity.'],
      [7, 'What is hashing? Explain the collision resolution techniques.'],
      [7, 'Explain BFS traversal of a graph with an algorithm.'],
      [7, "Explain Dijkstra's single source shortest path algorithm."],
      [7, 'Construct a binary tree from the given preorder and inorder traversal.'],
      [7, 'Explain B-tree and insert the given keys into a B-tree of order 5.'],
    ],
  },
];

/**
 * Build fake "raw text" in the AKTU paper layout, so rawText is not empty
 * and the keyword splitter can be tested on it.
 */
export function toRawText(paper) {
  const letters = 'abcdefghij';
  const a = paper.questions.slice(0, 7);
  const b = paper.questions.slice(7, 12);
  const c = paper.questions.slice(12);
  const lines = [
    'SAMPLE DATA - NOT A REAL AKTU PAPER',
    'Sub Code: BCS301',
    `B.TECH (SEM III) THEORY EXAMINATION ${paper.session}`,
    'DATA STRUCTURE',
    'Time: 3 Hours Total Marks: 70',
    'SECTION A',
    '1. Attempt all questions in brief. 2 x 7 = 14',
    ...a.map(([, t], i) => `${letters[i]}. ${t}`),
    'SECTION B',
    '2. Attempt any three of the following: 7 x 3 = 21',
    ...b.map(([, t], i) => `${letters[i]}. ${t}`),
    'SECTION C',
  ];
  for (let i = 0; i < c.length; i += 2) {
    lines.push(`${3 + i / 2}. Attempt any one part of the following: 7 x 1 = 7`);
    lines.push(`(a) ${c[i][1]}`);
    if (c[i + 1]) lines.push(`(b) ${c[i + 1][1]}`);
  }
  return lines.join('\n');
}
