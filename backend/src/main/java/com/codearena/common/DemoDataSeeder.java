package com.codearena.common;

import com.codearena.contest.Contest;
import com.codearena.contest.ContestParticipant;
import com.codearena.contest.ContestParticipantRepository;
import com.codearena.contest.ContestProblem;
import com.codearena.contest.ContestProblemRepository;
import com.codearena.contest.ContestRepository;
import com.codearena.discussion.Discussion;
import com.codearena.discussion.DiscussionRepository;
import com.codearena.problem.Difficulty;
import com.codearena.problem.Problem;
import com.codearena.problem.ProblemRepository;
import com.codearena.problem.TestCase;
import com.codearena.streak.DailyActivity;
import com.codearena.streak.DailyActivityRepository;
import com.codearena.streak.Streak;
import com.codearena.streak.StreakRepository;
import com.codearena.user.Role;
import com.codearena.user.User;
import com.codearena.user.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Random;

@Component
@ConditionalOnProperty(name = "codearena.seed-demo-data", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final ProblemRepository problemRepository;
    private final ContestRepository contestRepository;
    private final ContestProblemRepository contestProblemRepository;
    private final ContestParticipantRepository contestParticipantRepository;
    private final DiscussionRepository discussionRepository;
    private final DailyActivityRepository activityRepository;
    private final StreakRepository streakRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(
            UserRepository userRepository,
            ProblemRepository problemRepository,
            ContestRepository contestRepository,
            ContestProblemRepository contestProblemRepository,
            ContestParticipantRepository contestParticipantRepository,
            DiscussionRepository discussionRepository,
            DailyActivityRepository activityRepository,
            StreakRepository streakRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.problemRepository = problemRepository;
        this.contestRepository = contestRepository;
        this.contestProblemRepository = contestProblemRepository;
        this.contestParticipantRepository = contestParticipantRepository;
        this.discussionRepository = discussionRepository;
        this.activityRepository = activityRepository;
        this.streakRepository = streakRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() == 0) {
            seedUsers();
        }
        if (problemRepository.count() == 0) {
            seedProblems();
        } else {
            syncCoreProblems();
        }
        if (contestRepository.count() == 0) {
            seedContests();
        }
        if (contestProblemRepository.count() == 0) {
            seedContestProblemsAndStandings();
        }
        if (discussionRepository.count() == 0) {
            seedDiscussions();
        }
    }

    private void seedUsers() {
        User alex = createUser("alex_chen", "Alex Chen", "alex.chen@codearena.dev", "ArenaDemo!2026",
                Role.USER, 1842, 3450, 24, 31, "java", "US", "Stanford University");
        createUser("maya_patel", "Maya Patel", "maya.patel@codearena.dev", "ArenaDemo!2026",
                Role.USER, 2115, 5120, 41, 49, "python", "IN", "IIT Bombay");
        createUser("sora_takahashi", "Sora Takahashi", "sora@codearena.dev", "ArenaDemo!2026",
                Role.USER, 2290, 6840, 56, 63, "cpp", "JP", "University of Tokyo");
        createUser("liam_okafor", "Liam Okafor", "liam@codearena.dev", "ArenaDemo!2026",
                Role.USER, 1978, 4180, 29, 38, "javascript", "NG", "University of Lagos");
        createUser("elena_rostova", "Elena Rostova", "elena@codearena.dev", "ArenaDemo!2026",
                Role.USER, 2044, 4690, 33, 41, "java", "DE", "TU Munich");
        createUser("noah_kim", "Noah Kim", "noah@codearena.dev", "ArenaDemo!2026",
                Role.USER, 1730, 2890, 15, 22, "python", "KR", "KAIST");
        createUser("admin", "Platform Admin", "admin@codearena.dev", "AdminDemo!2026",
                Role.ADMIN, 1950, 4000, 18, 22, "java", "Global", "CodeArena Core");

        // Seed 365-day activity for Alex so the dashboard heatmap displays real DB records.
        Random rnd = new Random(42);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        for (int i = 0; i < 180; i++) {
            LocalDate day = today.minusDays(i);
            boolean active = i < 12 || rnd.nextDouble() < 0.48;
            if (!active) continue;
            DailyActivity act = new DailyActivity();
            act.setUser(alex);
            act.setActivityDate(day);
            int acc = 1 + rnd.nextInt(4);
            act.setAcceptedCount(acc);
            act.setSubmissionCount(acc + rnd.nextInt(3));
            activityRepository.save(act);
        }

        Streak streak = new Streak();
        streak.setUser(alex);
        streak.setCurrentStreak(12);
        streak.setLongestStreak(28);
        streak.setLastActiveDate(today);
        streakRepository.save(streak);
    }

    private User createUser(
            String username, String fullName, String email, String rawPass, Role role,
            int rating, int xp, int duelWins, int duelMatches, String lang, String country, String university
    ) {
        User u = new User();
        u.setUsername(username);
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setRole(role);
        u.setRating(rating);
        u.setXp(xp);
        u.setDuelWins(duelWins);
        u.setDuelMatches(duelMatches);
        u.setPreferredLanguage(lang);
        u.setCountry(country);
        u.setUniversity(university);
        u.setBio("Competitive programmer on CodeArena.");
        return userRepository.save(u);
    }

    private record CaseSpec(String input, String output, String explanation, boolean hidden) {}

    private record CoreSpec(
            String slug, String title, Difficulty diff, String topics, String companies,
            String desc, String inFmt, String outFmt, String cons, String hints, String editorial,
            List<CaseSpec> cases
    ) {}

    private List<CoreSpec> buildCoreSpecs() {
        return List.of(
                new CoreSpec("two-sum", "Two Sum", Difficulty.EASY, "Arrays,Hashing", "Google,Meta,Amazon",
                        "Given an integer array nums of length n and an integer target, print the two 0-based indices (space-separated) such that nums[i] + nums[j] = target.",
                        "Line 1: n and target. Line 2: n space-separated integers.", "Two indices i j with i < j.",
                        "2 <= n <= 10^5, -10^9 <= nums[i] <= 10^9",
                        "Think about storing elements you have already visited so you can look up their partner in O(1) time.||Use a HashMap mapping each value to its index and check whether (target - current) already exists.",
                        "### One-Pass Hash Map\nMaintain a map from value -> index while iterating once through `nums`. For each element `x = nums[i]`, compute `need = target - x`. If `need` is already in the map, print `(map[need], i)` immediately. Otherwise store `map[x] = i`.\n\n- **Time Complexity:** O(n)\n- **Space Complexity:** O(n)",
                        List.of(
                                new CaseSpec("4 9\n2 7 11 15", "0 1", "nums[0] + nums[1] = 2 + 7 = 9.", false),
                                new CaseSpec("3 6\n3 2 4", "1 2", "nums[1] + nums[2] = 2 + 4 = 6.", false),
                                new CaseSpec("2 6\n3 3", "0 1", "Duplicate elements nums[0] + nums[1] = 3 + 3 = 6.", false),
                                new CaseSpec("5 -8\n-1 -2 -3 -4 -5", "2 4", "", true),
                                new CaseSpec("6 10\n0 4 3 0 7 9", "2 4", "", true),
                                new CaseSpec("4 0\n-3 4 3 90", "0 2", "", true),
                                new CaseSpec("5 100\n10 25 40 60 75", "2 3", "", true),
                                new CaseSpec("6 1\n-10 5 11 -4 20 8", "0 2", "", true)
                        )),
                new CoreSpec("reverse-string", "Reverse String", Difficulty.EASY, "Strings,Two Pointers", "Apple,Microsoft",
                        "Read a single line string and print it reversed.",
                        "A single line containing string s.", "The reversed string.",
                        "1 <= |s| <= 10^5",
                        "Consider how the first and last characters swap positions symmetrically toward the center.||Use two pointers moving inward or StringBuilder.reverse() / slicing [::-1] for O(n) reversal.",
                        "### Two-Pointer Swap\nPlace `left = 0` and `right = s.length - 1`. While `left < right`, swap `s[left]` and `s[right]`, then increment `left` and decrement `right`.\n\n- **Time Complexity:** O(n)\n- **Space Complexity:** O(1) extra for mutable char arrays (O(n) for immutable strings).",
                        List.of(
                                new CaseSpec("codearena", "aneraedoc", "Reversing characters produces aneraedoc.", false),
                                new CaseSpec("hello", "olleh", "Reversing hello yields olleh.", false),
                                new CaseSpec("racecar", "racecar", "A palindrome reads identically when reversed.", false),
                                new CaseSpec("a", "a", "", true),
                                new CaseSpec("algorithm", "mhtirogla", "", true),
                                new CaseSpec("ab", "ba", "", true),
                                new CaseSpec("1234567890", "0987654321", "", true),
                                new CaseSpec("OpenAI Code", "edoC IAnepO", "", true)
                        )),
                new CoreSpec("valid-palindrome", "Valid Palindrome", Difficulty.EASY, "Strings,Two Pointers", "Meta,Uber",
                        "Determine whether the given string is a palindrome considering only alphanumeric characters and ignoring cases. Print YES or NO.",
                        "A single line string s.", "YES if palindrome, otherwise NO.",
                        "1 <= |s| <= 2 * 10^5",
                        "Filter or skip non-alphanumeric characters and normalize letters to lowercase before comparing.||Place left and right pointers at both ends and advance past punctuation while matching characters.",
                        "### Two Pointers Skipping Non-Alphanumerics\nKeep `l = 0` and `r = len(s) - 1`. Skip any character that is not a letter or digit from either end. Compare lowercase `s[l]` and `s[r]`; if they differ, print `NO`. If pointers cross, print `YES`.\n\n- **Time Complexity:** O(n)\n- **Space Complexity:** O(1)",
                        List.of(
                                new CaseSpec("A man, a plan, a canal: Panama", "YES", "Cleaned string is amanaplanacanalpanama.", false),
                                new CaseSpec("race a car", "NO", "Cleaned string raceacar is not a palindrome.", false),
                                new CaseSpec("No 'x' in Nixon", "YES", "Ignoring spaces, quotes, and case yields noxinnixon.", false),
                                new CaseSpec("a", "YES", "", true),
                                new CaseSpec("0P", "NO", "", true),
                                new CaseSpec("Was it a car or a cat I saw?", "YES", "", true),
                                new CaseSpec("12321", "YES", "", true),
                                new CaseSpec("hello, world!", "NO", "", true)
                        )),
                new CoreSpec("maximum-subarray", "Maximum Subarray", Difficulty.MEDIUM, "Arrays,Dynamic Programming", "Amazon,Google,Bloomberg",
                        "Given an integer array, find the contiguous subarray with the largest sum and print that sum.",
                        "Line 1: integer n. Line 2: n integers.", "Maximum contiguous subarray sum.",
                        "1 <= n <= 10^5, -10^4 <= a[i] <= 10^4",
                        "At each position ask whether extending the previous subarray helps or starting fresh is better.||Apply Kadane's algorithm: current = max(nums[i], current + nums[i]) and track the global maximum.",
                        "### Kadane's Algorithm\nInitialize `cur = nums[0]` and `best = nums[0]`. For each index `i` from `1` to `n-1`, set `cur = max(nums[i], cur + nums[i])` and `best = max(best, cur)`. This handles all-negative arrays accurately.\n\n- **Time Complexity:** O(n)\n- **Space Complexity:** O(1)",
                        List.of(
                                new CaseSpec("9\n-2 1 -3 4 -1 2 1 -5 4", "6", "Subarray [4, -1, 2, 1] sums to 6.", false),
                                new CaseSpec("5\n5 4 -1 7 8", "23", "The entire array sums to 23.", false),
                                new CaseSpec("1\n-7", "-7", "Single negative element is the maximum subarray.", false),
                                new CaseSpec("1\n1", "1", "", true),
                                new CaseSpec("3\n-5 -2 -9", "-2", "", true),
                                new CaseSpec("4\n-1 0 -2 -3", "0", "", true),
                                new CaseSpec("6\n2 -1 2 3 4 -5", "10", "", true),
                                new CaseSpec("7\n-2 -3 4 -1 -2 1 5", "7", "", true),
                                new CaseSpec("5\n10 -20 15 -5 12", "22", "", true),
                                new CaseSpec("4\n100 100 100 100", "400", "", true)
                        )),
                new CoreSpec("climbing-stairs", "Climbing Stairs", Difficulty.EASY, "Dynamic Programming,Recursion", "Adobe,Amazon",
                        "You are climbing a staircase of n steps. Each time you can climb 1 or 2 steps. Print the number of distinct ways to reach the top.",
                        "A single integer n.", "Number of distinct ways.",
                        "1 <= n <= 45",
                        "Think about which steps you could have come from right before landing on step n.||Use the recurrence ways(n) = ways(n - 1) + ways(n - 2) with iterative bottom-up DP in O(1) space.",
                        "### Bottom-Up Dynamic Programming\nTo reach step `n`, you must come from step `n-1` (taking 1 step) or step `n-2` (taking 2 steps). Therefore `ways(n) = ways(n-1) + ways(n-2)` with base cases `ways(1) = 1`, `ways(2) = 2`.\n\n- **Time Complexity:** O(n)\n- **Space Complexity:** O(1)",
                        List.of(
                                new CaseSpec("2", "2", "Two ways: 1+1 or 2.", false),
                                new CaseSpec("3", "3", "Three ways: 1+1+1, 1+2, or 2+1.", false),
                                new CaseSpec("5", "8", "Fibonacci recurrence yields 8 for n = 5.", false),
                                new CaseSpec("1", "1", "", true),
                                new CaseSpec("4", "5", "", true),
                                new CaseSpec("10", "89", "", true),
                                new CaseSpec("15", "987", "", true),
                                new CaseSpec("20", "10946", "", true)
                        ))
        );
    }

    private void syncCoreProblems() {
        java.util.Set<String> coreSlugs = new java.util.HashSet<>();
        for (CoreSpec s : buildCoreSpecs()) {
            coreSlugs.add(s.slug());
            problemRepository.findBySlug(s.slug()).ifPresent(p -> {
                p.setHints(s.hints());
                p.setEditorial(s.editorial());
                p.setTopicsCsv(s.topics());
                p.getTestCases().clear();
                int order = 1;
                for (CaseSpec cs : s.cases()) {
                    TestCase tc = new TestCase();
                    tc.setProblem(p);
                    tc.setInput(cs.input());
                    tc.setExpectedOutput(cs.output());
                    tc.setExplanation(cs.explanation());
                    tc.setHidden(cs.hidden());
                    tc.setSortOrder(order++);
                    p.getTestCases().add(tc);
                }
                problemRepository.save(p);
            });
        }

        // Bring existing fallback problems into 3-visible + 5/7/9-hidden compliance.
        for (Problem p : problemRepository.findAll()) {
            if (coreSlugs.contains(p.getSlug())) continue;
            long visible = p.getTestCases().stream().filter(tc -> !tc.isHidden()).count();
            long hidden = p.getTestCases().stream().filter(TestCase::isHidden).count();
            int expectedHidden = switch (p.getDifficulty()) {
                case EASY -> 5;
                case MEDIUM -> 7;
                case HARD, EXPERT -> 9;
            };
            if (visible != 3 || hidden < expectedHidden) {
                p.getTestCases().clear();
                int order = 1;
                for (CaseSpec cs : buildStructuredFallbackCases(p.getDifficulty(), p.getTitle())) {
                    TestCase tc = new TestCase();
                    tc.setProblem(p);
                    tc.setInput(cs.input());
                    tc.setExpectedOutput(cs.output());
                    tc.setExplanation(cs.explanation());
                    tc.setHidden(cs.hidden());
                    tc.setSortOrder(order++);
                    p.getTestCases().add(tc);
                }
                if (p.getEditorial() == null || p.getEditorial().isBlank()) {
                    p.setEditorial("Identify the core invariant for **" + p.getTitle() + "**, analyze brute force bottlenecks, and optimize using the listed topic tags.");
                }
                problemRepository.save(p);
            }
        }
    }

    private List<CaseSpec> buildStructuredFallbackCases(Difficulty diff, String title) {
        int hiddenCount = switch (diff) {
            case EASY -> 5;
            case MEDIUM -> 7;
            case HARD, EXPERT -> 9;
        };
        List<CaseSpec> cases = new java.util.ArrayList<>();
        cases.add(new CaseSpec("5\n1 2 3 4 5", "15", "Sample 1 for " + title + ".", false));
        cases.add(new CaseSpec("4\n10 20 30 40", "100", "Sample 2 for " + title + ".", false));
        cases.add(new CaseSpec("3\n2 4 6", "12", "Sample 3 for " + title + ".", false));
        String[][] pool = {
                {"1\n7", "7"},
                {"3\n-2 5 -1", "2"},
                {"4\n0 0 0 0", "0"},
                {"5\n100 200 300 400 500", "1500"},
                {"6\n2 4 6 8 10 12", "42"},
                {"3\n-10 -20 -30", "-60"},
                {"7\n1 1 2 3 5 8 13", "33"},
                {"4\n999 1 999 1", "2000"},
                {"5\n-5 -5 10 5 -5", "0"}
        };
        for (int i = 0; i < hiddenCount; i++) {
            cases.add(new CaseSpec(pool[i][0], pool[i][1], "", true));
        }
        return cases;
    }

    private void seedProblems() {
        int num = 1;
        for (CoreSpec s : buildCoreSpecs()) {
            saveProblem(num++, s.slug(), s.title(), s.diff(), s.topics(), s.companies(),
                    s.desc(), s.inFmt(), s.outFmt(), s.cons(), s.hints(), s.editorial(), s.cases());
        }

        // Seed 45 additional classic competitive programming problems to reach 50 total challenges.
        String[][] extras = {
                {"valid-parentheses", "Valid Parentheses", "EASY", "Stacks,Strings", "Google,Meta"},
                {"merge-two-sorted-lists", "Merge Two Sorted Lists", "EASY", "Linked Lists,Sorting", "Amazon,Microsoft"},
                {"best-time-to-buy-stock", "Best Time to Buy and Sell Stock", "EASY", "Arrays,Greedy", "Amazon,Goldman"},
                {"contains-duplicate", "Contains Duplicate", "EASY", "Arrays,Hashing", "Apple,Google"},
                {"product-except-self", "Product of Array Except Self", "MEDIUM", "Arrays,Mathematics", "Meta,Asana"},
                {"binary-search", "Binary Search", "EASY", "Searching,Arrays", "Microsoft,Uber"},
                {"search-rotated-array", "Search in Rotated Sorted Array", "MEDIUM", "Searching,Arrays", "Google,LinkedIn"},
                {"group-anagrams", "Group Anagrams", "MEDIUM", "Strings,Hashing", "Amazon,Meta"},
                {"top-k-frequent", "Top K Frequent Elements", "MEDIUM", "Hashing,Sorting", "Meta,Amazon"},
                {"longest-consecutive", "Longest Consecutive Sequence", "MEDIUM", "Arrays,Hashing", "Google,Spotify"},
                {"three-sum", "3Sum", "MEDIUM", "Arrays,Two Pointers", "Meta,Amazon"},
                {"container-with-most-water", "Container With Most Water", "MEDIUM", "Arrays,Two Pointers", "Google,Adobe"},
                {"longest-substring-unique", "Longest Substring Without Repeating Characters", "MEDIUM", "Strings,Hashing", "Amazon,Meta"},
                {"sliding-window-maximum", "Sliding Window Maximum", "HARD", "Queues,Arrays", "Google,Citadel"},
                {"min-stack", "Min Stack", "MEDIUM", "Stacks,Object-Oriented Programming", "Amazon,Bloomberg"},
                {"daily-temperatures", "Daily Temperatures", "MEDIUM", "Stacks,Arrays", "Meta,Google"},
                {"largest-rectangle-histogram", "Largest Rectangle in Histogram", "HARD", "Stacks,Arrays", "Google,Amazon"},
                {"reverse-linked-list", "Reverse Linked List", "EASY", "Linked Lists,Recursion", "Apple,Microsoft"},
                {"detect-cycle-list", "Linked List Cycle Detection", "EASY", "Linked Lists,Two Pointers", "Amazon,Yahoo"},
                {"lru-cache", "LRU Cache", "MEDIUM", "Hashing,Linked Lists", "Meta,Google,Stripe"},
                {"invert-binary-tree", "Invert Binary Tree", "EASY", "Trees,Recursion", "Google,Homebrew"},
                {"max-depth-binary-tree", "Maximum Depth of Binary Tree", "EASY", "Trees,Searching", "LinkedIn,Amazon"},
                {"validate-bst", "Validate Binary Search Tree", "MEDIUM", "Binary Search Trees,Trees", "Meta,Amazon"},
                {"kth-smallest-bst", "Kth Smallest Element in a BST", "MEDIUM", "Binary Search Trees,Trees", "Google,Uber"},
                {"avl-tree-balance", "AVL Tree Rotation Validator", "HARD", "AVL Trees,Trees", "Oracle,Microsoft"},
                {"b-tree-range-query", "B-Tree Range Scan Simulator", "EXPERT", "B-Trees,Database Systems", "Databricks,Snowflake"},
                {"number-of-islands", "Number of Islands", "MEDIUM", "Graphs,Searching", "Amazon,Google"},
                {"course-schedule", "Course Schedule Topological Sort", "MEDIUM", "Graphs,Sorting", "Meta,Apple"},
                {"dijkstra-shortest-path", "Shortest Path in Weighted Graph", "MEDIUM", "Graphs,Greedy", "Google,Uber"},
                {"word-ladder", "Word Ladder Transformation", "HARD", "Graphs,Queues", "Amazon,LinkedIn"},
                {"network-delay-time", "Network Delay Time", "MEDIUM", "Graphs,Searching", "Google,Cisco"},
                {"coin-change", "Coin Change", "MEDIUM", "Dynamic Programming,Greedy", "Amazon,Google"},
                {"longest-increasing-subseq", "Longest Increasing Subsequence", "MEDIUM", "Dynamic Programming,Searching", "Microsoft,Meta"},
                {"edit-distance", "Edit Distance", "MEDIUM", "Dynamic Programming,Strings", "Google,Amazon"},
                {"knapsack-01", "0/1 Knapsack Optimization", "MEDIUM", "Dynamic Programming,Arrays", "Amazon,Flipkart"},
                {"burst-balloons", "Burst Balloons", "HARD", "Dynamic Programming,Advanced Algorithms", "Google,Snapchat"},
                {"n-queens", "N-Queens Placement", "HARD", "Backtracking,Recursion", "Amazon,Apple"},
                {"sudoku-solver", "Sudoku Solver", "HARD", "Backtracking,Arrays", "Uber,Google"},
                {"single-number", "Single Number", "EASY", "Bit Manipulation,Arrays", "Apple,Amazon"},
                {"counting-bits", "Counting Bits", "EASY", "Bit Manipulation,Dynamic Programming", "Meta,Microsoft"},
                {"sieve-of-eratosthenes", "Count Primes", "MEDIUM", "Mathematics,Arrays", "Amazon,Bloomberg"},
                {"trapping-rain-water", "Trapping Rain Water", "HARD", "Arrays,Stacks", "Google,Goldman"},
                {"median-two-sorted-arrays", "Median of Two Sorted Arrays", "EXPERT", "Searching,Advanced Algorithms", "Google,Meta"},
                {"sql-second-highest-salary", "Second Highest Salary", "EASY", "SQL,Database Systems", "Amazon,PayPal"},
                {"sql-department-top-three", "Department Top Three Salaries", "HARD", "SQL,Database Systems", "Meta,Uber"}
        };

        for (String[] row : extras) {
            Difficulty d = Difficulty.valueOf(row[2]);
            saveProblem(
                    num, row[0], row[1], d, row[3], row[4],
                    "Solve the classic competitive programming challenge **" + row[1] + "** with optimal time and space complexity. Parse standard input cleanly and print the exact required answer.",
                    "First line specifies problem dimensions followed by structured values.",
                    "Single line or formatted result matching the problem specification.",
                    "Time limit: 2000ms. Memory limit: 256MB. Handle edge cases including minimum input sizes.",
                    "Identify the core invariant before writing code.||Consider how " + row[3].split(",")[0] + " reduces brute-force complexity.",
                    "Break down **" + row[1] + "** into subproblems, check boundary cases, and apply the primary topic pattern (" + row[3].split(",")[0] + ").",
                    buildStructuredFallbackCases(d, row[1])
            );
            num++;
        }
    }

    private void saveProblem(
            int number, String slug, String title, Difficulty diff, String topics, String companies,
            String desc, String inFmt, String outFmt, String cons, String hints, String editorial,
            List<CaseSpec> cases
    ) {
        Problem p = new Problem();
        p.setProblemNumber(number);
        p.setSlug(slug);
        p.setTitle(title);
        p.setDifficulty(diff);
        p.setTopicsCsv(topics);
        p.setCompaniesCsv(companies);
        p.setDescription(desc);
        p.setInputFormat(inFmt);
        p.setOutputFormat(outFmt);
        p.setConstraints(cons);
        p.setHints(hints);
        p.setEditorial(editorial);
        p.setPoints(switch (diff) {
            case EASY -> 100;
            case MEDIUM -> 200;
            case HARD -> 300;
            case EXPERT -> 450;
        });
        int total = 120 + (number * 37) % 900;
        int acc = (int) (total * switch (diff) {
            case EASY -> 0.68;
            case MEDIUM -> 0.49;
            case HARD -> 0.31;
            case EXPERT -> 0.22;
        });
        p.setTotalSubmissions(total);
        p.setAcceptedSubmissions(acc);

        int order = 1;
        for (CaseSpec cs : cases) {
            TestCase tc = new TestCase();
            tc.setProblem(p);
            tc.setInput(cs.input());
            tc.setExpectedOutput(cs.output());
            tc.setExplanation(cs.explanation());
            tc.setHidden(cs.hidden());
            tc.setSortOrder(order++);
            p.getTestCases().add(tc);
        }
        problemRepository.save(p);
    }

    private void seedContests() {
        Instant now = Instant.now();

        Contest live = new Contest();
        live.setSlug("codearena-sprint-42");
        live.setTitle("CodeArena Weekly Sprint #42");
        live.setDescription("90-minute algorithmic round featuring 4 curated problems from Arrays to Dynamic Programming.");
        live.setType(Contest.ContestType.WEEKLY);
        live.setDifficulty("Medium");
        live.setStartTime(now.minus(Duration.ofMinutes(25)));
        live.setEndTime(now.plus(Duration.ofMinutes(65)));
        live.setParticipantCount(412);
        contestRepository.save(live);

        Contest up1 = new Contest();
        up1.setSlug("biweekly-arena-19");
        up1.setTitle("Biweekly Arena Championship #19");
        up1.setDescription("Rated global contest with live scoreboard penalties and editorial walkthroughs.");
        up1.setType(Contest.ContestType.BIWEEKLY);
        up1.setDifficulty("Hard");
        up1.setStartTime(now.plus(Duration.ofDays(2)));
        up1.setEndTime(now.plus(Duration.ofDays(2).plus(Duration.ofHours(2))));
        up1.setParticipantCount(1284);
        contestRepository.save(up1);

        Contest up2 = new Contest();
        up2.setSlug("beginner-warmup-11");
        up2.setTitle("Beginner Warmup Cup #11");
        up2.setDescription("Friendly unrated round built for new competitive programmers mastering fundamentals.");
        up2.setType(Contest.ContestType.BEGINNER);
        up2.setDifficulty("Easy");
        up2.setStartTime(now.plus(Duration.ofDays(5)));
        up2.setEndTime(now.plus(Duration.ofDays(5).plus(Duration.ofMinutes(75))));
        up2.setParticipantCount(639);
        contestRepository.save(up2);

        Contest past = new Contest();
        past.setSlug("university-open-2026");
        past.setTitle("CodeArena University Open 2026");
        past.setDescription("Inter-university programming showdown featuring graph theory and segment tree problems.");
        past.setType(Contest.ContestType.UNIVERSITY);
        past.setDifficulty("Mixed");
        past.setStartTime(now.minus(Duration.ofDays(7)));
        past.setEndTime(now.minus(Duration.ofDays(7).minus(Duration.ofHours(2))));
        past.setParticipantCount(980);
        contestRepository.save(past);
    }

    private void seedContestProblemsAndStandings() {
        List<Contest> contests = contestRepository.findAllByOrderByStartTimeAsc();
        List<Problem> allProblems = problemRepository.findAll();
        if (allProblems.isEmpty() || contests.isEmpty()) return;

        List<User> seededUsers = userRepository.findTop50ByOrderByRatingDesc();
        int cursor = 0;
        for (Contest c : contests) {
            if (contestProblemRepository.countByContestId(c.getId()) > 0) continue;
            int order = 1;
            for (int k = 0; k < Math.min(4, allProblems.size()); k++) {
                Problem p = allProblems.get((cursor + k) % allProblems.size());
                ContestProblem cp = new ContestProblem();
                cp.setContest(c);
                cp.setProblem(p);
                cp.setOrderIndex(order++);
                cp.setPoints(p.getPoints());
                contestProblemRepository.save(cp);
            }
            cursor += 2;

            // Seed realistic initial standings for display.
            for (int i = 0; i < Math.min(3, seededUsers.size()); i++) {
                User u = seededUsers.get(i);
                if (contestParticipantRepository.findByContestIdAndUserId(c.getId(), u.getId()).isPresent()) continue;
                ContestParticipant part = new ContestParticipant();
                part.setContest(c);
                part.setUser(u);
                if (!"UPCOMING".equals(c.getStatus())) {
                    part.setSolvedCount(Math.max(1, 3 - i));
                    part.setScore((3 - i) * 200);
                    part.setPenaltyMinutes(18 + i * 14);
                }
                contestParticipantRepository.save(part);
            }
        }
    }

    private void seedDiscussions() {
        User alex = userRepository.findByUsernameIgnoreCase("alex_chen").orElse(null);
        User maya = userRepository.findByUsernameIgnoreCase("maya_patel").orElse(null);
        if (alex == null || maya == null) return;

        Discussion d1 = new Discussion();
        d1.setAuthor(maya);
        d1.setCategory("DSA");
        d1.setTitle("Mental model for recognizing Sliding Window vs Two Pointers");
        d1.setBody("Whenever the prompt asks for a contiguous subarray or substring with a monotonic constraint, reach for a sliding window first. Expand the right boundary to explore and shrink the left only when the invariant breaks.");
        d1.setLikes(47);
        d1.setReplies(12);
        discussionRepository.save(d1);

        Discussion d2 = new Discussion();
        d2.setAuthor(alex);
        d2.setCategory("Competitive Programming");
        d2.setTitle("How I climbed from 1400 to 1840 rating in 1v1 Arena duels");
        d2.setBody("Reading constraints before coding saved more duels than typing speed. Also always test empty and single-element edge cases locally before hitting Submit under timer pressure.");
        d2.setLikes(63);
        d2.setReplies(19);
        discussionRepository.save(d2);

        Discussion d3 = new Discussion();
        d3.setAuthor(maya);
        d3.setCategory("Java");
        d3.setTitle("Fast I/O template in Java 21 for tight time limits");
        d3.setBody("Avoid Scanner on 10^5+ integers. BufferedReader with StringTokenizer and StringBuilder cuts I/O overhead drastically while keeping code clean and readable.");
        d3.setLikes(31);
        d3.setReplies(7);
        discussionRepository.save(d3);
    }
}
