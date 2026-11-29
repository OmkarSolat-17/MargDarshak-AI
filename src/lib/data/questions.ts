/**
 * Adaptive assessment item bank.
 *
 * Items are calibrated on a 2-parameter logistic (2PL) IRT scale:
 *   b = difficulty  (-2.2 easy  ->  +2.2 hard), on the same logit scale as ability θ
 *   a = discrimination (how sharply the item separates ability around b)
 *
 * The engine (lib/ai/irt.ts) picks the next item by maximum Fisher information
 * at the current θ estimate, so a strong candidate is pushed upward fast and a
 * struggling one is not punished with ten impossible questions.
 */

export interface Question {
  id: string;
  skillId: string;
  b: number;
  a: number;
  stem: string;
  options: string[];
  answer: number;
  why: string;
}

type Q = [string, number, number, string, string, number, string];

/** skillId -> items */
const BANK: Record<string, Q[]> = {
  "programming-fundamentals": [
    ["pf1", -1.9, 1.1, "What is the value of `x` after: `x = 5; x += x * 2;`", "10|15|5|20", 1, "x * 2 is 10, added to the original 5 gives 15."],
    ["pf2", -1.2, 1.2, "A function that calls itself is called:", "Iterative|Recursive|Polymorphic|Static", 1, "Self-invocation is the definition of recursion; it needs a base case to terminate."],
    ["pf3", -0.4, 1.3, "What does this print? `for i in range(3): pass` then `print(i)` (Python)", "0|2|3|NameError", 1, "`range(3)` yields 0,1,2 and Python leaks the loop variable, so `i` is 2."],
    ["pf4", 0.4, 1.4, "Which has the smallest asymptotic growth?", "O(n log n)|O(n²)|O(2ⁿ)|O(n)", 3, "Linear O(n) grows slower than n log n, n² and exponential."],
    ["pf5", 1.1, 1.3, "Passing a mutable list to a function and reassigning it inside (`lst = []`) affects the caller?", "Yes, always|No — rebinding the local name doesn't affect the caller|Only in Java|Only for ints", 1, "Rebinding the parameter name is local. Mutating in place (`lst.append`) would be visible."],
  ],
  dsa: [
    ["ds1", -1.4, 1.2, "Average-case lookup in a hash table:", "O(1)|O(log n)|O(n)|O(n log n)", 0, "Hashing gives constant average lookup; worst case degrades to O(n) with collisions."],
    ["ds2", -0.6, 1.3, "Which structure gives FIFO ordering?", "Stack|Queue|Heap|Trie", 1, "Queue = first in, first out. Stack is LIFO."],
    ["ds3", 0.1, 1.5, "Binary search requires the input to be:", "Hashed|Sorted|Balanced|Unique", 1, "Binary search halves the range using order, so the array must be sorted."],
    ["ds4", 0.8, 1.5, "Time complexity of building a heap from n elements with heapify:", "O(n log n)|O(n)|O(log n)|O(n²)", 1, "Bottom-up heapify is O(n); inserting one at a time would be O(n log n)."],
    ["ds5", 1.5, 1.4, "Shortest path on a graph with negative edge weights (no negative cycles):", "Dijkstra|Bellman-Ford|BFS|Prim", 1, "Dijkstra breaks on negative weights; Bellman-Ford relaxes edges n-1 times and handles them."],
    ["ds6", 2.0, 1.2, "You need the k largest of a 10⁸-element stream in O(n log k) with O(k) memory:", "Sort then slice|Min-heap of size k|Max-heap of size n|Quickselect on the full stream", 1, "A size-k min-heap keeps the current top k; each element costs O(log k) and memory stays O(k)."],
  ],
  git: [
    ["gt1", -1.6, 1.1, "Which command stages all modified files?", "git commit -a|git add .|git push|git stash", 1, "`git add .` stages changes in the working tree for the next commit."],
    ["gt2", -0.3, 1.3, "You committed to `main` but wanted a branch. Safest fix before pushing:", "git reset --hard|Create branch at HEAD, then reset main back|git revert|Delete .git", 1, "`git branch feature` then `git reset --keep HEAD~1` on main preserves the work."],
    ["gt3", 0.7, 1.4, "`git rebase` vs `git merge` — the key difference:", "Rebase is faster|Rebase rewrites commit history into a linear sequence|Merge deletes branches|No difference", 1, "Rebase replays commits onto a new base, producing linear history but new SHAs."],
    ["gt4", 1.4, 1.2, "A force-push to a shared branch is dangerous mainly because:", "It's slow|It can discard teammates' commits that you don't have locally|It locks the repo|It creates tags", 1, "Force-push overwrites remote refs; anything not in your local history is orphaned."],
  ],
  sql: [
    ["sq1", -1.7, 1.1, "Which clause filters rows before grouping?", "HAVING|WHERE|ORDER BY|LIMIT", 1, "WHERE filters rows pre-aggregation; HAVING filters groups after."],
    ["sq2", -0.8, 1.3, "`LEFT JOIN` returns:", "Only matching rows|All left rows plus matches|All right rows plus matches|The cross product", 1, "Left rows are always kept; unmatched right columns come back NULL."],
    ["sq3", -0.1, 1.4, "Count customers who placed at least one order:", "SELECT COUNT(*) FROM orders|SELECT COUNT(DISTINCT customer_id) FROM orders|SELECT COUNT(customer_id) FROM customers|SELECT SUM(customer_id) FROM orders", 1, "COUNT(DISTINCT customer_id) de-duplicates customers with multiple orders."],
    ["sq4", 0.6, 1.5, "Which window function gives each row its rank with gaps on ties?", "ROW_NUMBER()|RANK()|DENSE_RANK()|NTILE()", 1, "RANK() leaves gaps after ties; DENSE_RANK() does not."],
    ["sq5", 1.3, 1.4, "`WHERE col IS NULL` vs `WHERE col = NULL`:", "Identical|`= NULL` is never true because NULL comparisons yield UNKNOWN|`= NULL` is faster|Both are syntax errors", 1, "SQL uses three-valued logic; any comparison with NULL is UNKNOWN, so the row is filtered out."],
    ["sq6", 1.9, 1.3, "A report query does a full scan on a 50M-row table filtered by `created_at >= ?`. Best first fix:", "Add more RAM|Add a B-tree index on created_at|Switch to NoSQL|Add DISTINCT", 1, "A B-tree index on the filtered column turns a scan into a range seek."],
  ],
  python: [
    ["py1", -1.8, 1.1, "`len([1, 2, 3])` returns:", "2|3|4|Error", 1, "len() returns the element count."],
    ["py2", -0.9, 1.2, "Which is a mutable built-in?", "tuple|str|list|frozenset", 2, "Lists can be modified in place; tuples, strings and frozensets cannot."],
    ["py3", -0.1, 1.3, "`[x*2 for x in range(4) if x % 2 == 0]` gives:", "[0, 2, 4, 6]|[0, 4]|[2, 6]|[0, 2]", 1, "Only 0 and 2 pass the filter, doubled to 0 and 4."],
    ["py4", 0.7, 1.4, "Why is `def f(x, acc=[])` a classic bug?", "It's a syntax error|The default list is created once and shared across calls|Lists can't be defaults|It's slower", 1, "Default arguments are evaluated at definition time, so state leaks between calls."],
    ["py5", 1.5, 1.3, "`@lru_cache` on a recursive Fibonacci changes complexity from:", "O(n) to O(1)|O(2ⁿ) to O(n)|O(n²) to O(n log n)|No change", 1, "Memoisation turns the exponential call tree into one computation per n."],
  ],
  javascript: [
    ["js1", -1.7, 1.1, "`typeof null` returns:", "\"null\"|\"object\"|\"undefined\"|\"number\"", 1, "A long-standing language bug: null reports as \"object\"."],
    ["js2", -0.7, 1.2, "`const` means:", "The value is immutable|The binding cannot be reassigned|It's hoisted to global|It's block-free", 1, "You can still mutate a const object's properties; you just can't rebind the name."],
    ["js3", 0.0, 1.4, "`[1,2,3].map(x => x*2)` returns:", "undefined|[2,4,6]|[1,2,3]|6", 1, "map returns a new array with the callback applied to each element."],
    ["js4", 0.8, 1.5, "What logs? `console.log(1); setTimeout(()=>console.log(2),0); Promise.resolve().then(()=>console.log(3));`", "1 2 3|1 3 2|3 1 2|1 2 then 3", 1, "Microtasks (promises) drain before macrotasks (timers), so 1, 3, 2."],
    ["js5", 1.6, 1.3, "A closure keeps a variable alive because:", "Variables are global|The inner function holds a reference to its defining scope|JS never frees memory|Of hoisting", 1, "The scope chain is retained as long as the inner function is reachable."],
  ],
  typescript: [
    ["ts1", -1.0, 1.2, "`unknown` differs from `any` because:", "It's faster|You must narrow it before use|It allows more operations|It's a runtime type", 1, "`unknown` is the type-safe counterpart to `any`: no operations until you narrow."],
    ["ts2", 0.3, 1.4, "`interface` vs `type` — a real difference:", "type is faster|Interfaces support declaration merging|type can't describe objects|Interfaces can't extend", 1, "Two interfaces with the same name merge; type aliases error on redeclaration."],
    ["ts3", 1.3, 1.3, "A generic constraint `<T extends { id: string }>` guarantees:", "T is a string|T has an `id` property typed string|T is an interface|T is nullable", 1, "`extends` constrains the shape T is allowed to take."],
  ],
  "html-css": [
    ["hc1", -1.8, 1.1, "Which tag is semantic for the main navigation?", "<div>|<nav>|<span>|<section>", 1, "<nav> communicates navigation to assistive tech and crawlers."],
    ["hc2", -0.8, 1.2, "`display: flex` on a container makes children lay out:", "Stacked in a grid|Along a main axis|Absolutely positioned|Hidden", 1, "Flexbox distributes children along a single main axis."],
    ["hc3", 0.1, 1.4, "Specificity: `#id` vs `.class` vs `element`:", "element > class > id|id > class > element|All equal|class > id > element", 1, "ID selectors outrank classes, which outrank bare element selectors."],
    ["hc4", 1.0, 1.4, "`position: sticky` requires:", "A parent with overflow:hidden|A threshold like `top: 0`|display:grid|A fixed height", 1, "Sticky needs at least one inset threshold to know when to stick."],
  ],
  react: [
    ["rc1", -1.5, 1.1, "A React component must return:", "A string|JSX or null|An object|A promise", 1, "Components return renderable output — JSX, a fragment, or null."],
    ["rc2", -0.6, 1.3, "`useState` returns:", "The value only|[value, setter]|A promise|A ref", 1, "It returns a tuple of the current state and its updater."],
    ["rc3", 0.2, 1.4, "A missing dependency in `useEffect`'s array usually causes:", "A crash|A stale closure reading old props/state|Infinite re-renders always|Nothing", 1, "The effect keeps the first render's captured values — the classic stale-closure bug."],
    ["rc4", 0.9, 1.5, "`key` on a list exists to:", "Style rows|Let React match elements across renders to preserve state|Sort the list|Speed up CSS", 1, "Keys give elements identity; index keys corrupt state when the list reorders."],
    ["rc5", 1.7, 1.3, "A parent re-renders and a memoised child still re-renders. Most likely cause:", "React.memo is broken|An inline object/function prop creates a new reference each render|Too much state|Strict mode", 1, "Referential inequality defeats shallow comparison — stabilise with useMemo/useCallback."],
  ],
  nodejs: [
    ["nd1", -1.0, 1.2, "Node.js is best suited to:", "CPU-bound number crunching|I/O-bound concurrent workloads|GPU training|Static HTML only", 1, "The event loop shines on many concurrent I/O operations."],
    ["nd2", 0.3, 1.4, "A long synchronous loop in a request handler:", "Runs in a worker|Blocks the event loop for every other request|Is auto-parallelised|Only slows that user", 1, "Node is single-threaded per process — blocking work stalls all pending requests."],
    ["nd3", 1.2, 1.3, "Best way to use all CPU cores in Node:", "More async/await|cluster module or multiple processes behind a load balancer|Bigger heap|setTimeout", 1, "Scale out with processes; the event loop itself stays single-threaded."],
  ],
  "rest-api": [
    ["ra1", -1.4, 1.1, "Which HTTP method should be idempotent?", "POST|PUT|PATCH (always)|CONNECT", 1, "Repeating the same PUT yields the same resource state."],
    ["ra2", -0.4, 1.3, "Correct status for 'authenticated but not allowed':", "401|403|404|400", 1, "401 means unauthenticated; 403 means authenticated but forbidden."],
    ["ra3", 0.5, 1.4, "`POST /users` succeeds and creates a resource. Best status:", "200|201 with a Location header|204|302", 1, "201 Created plus Location is the correct creation semantics."],
    ["ra4", 1.4, 1.3, "Cursor pagination beats offset pagination mainly because:", "It's shorter|Offset gets slow and skips/duplicates rows as data shifts|Cursors are cached|It's required by REST", 1, "`OFFSET 100000` scans and discards; cursors seek directly and stay stable under writes."],
  ],
  "api-design": [
    ["ad1", -0.5, 1.3, "Versioning an API prevents:", "Caching|Breaking existing clients when the contract changes|Rate limits|Latency", 1, "Versions let you evolve the contract without breaking deployed consumers."],
    ["ad2", 0.9, 1.4, "A mobile client needs 3 round-trips to render one screen. Best API fix:", "Add caching headers|Provide a composed/aggregate endpoint (or GraphQL)|Increase rate limits|Switch to XML", 1, "Chattiness is a design problem — shape the response to the screen."],
  ],
  "database-design": [
    ["db1", -0.9, 1.2, "A foreign key enforces:", "Uniqueness|Referential integrity|Encryption|Sort order", 1, "It guarantees the referenced row exists."],
    ["db2", 0.2, 1.4, "Third normal form mainly removes:", "All joins|Transitive dependencies on non-key attributes|Indexes|NULLs", 1, "3NF removes attributes that depend on another non-key attribute."],
    ["db3", 1.3, 1.3, "You denormalise a reporting table. The trade-off is:", "Less storage|Faster reads, higher write cost and consistency risk|Better integrity|Fewer indexes", 1, "Denormalisation buys read speed with duplicated data you must keep in sync."],
  ],
  "relational-db": [
    ["rd1", -1.2, 1.2, "ACID's 'I' stands for:", "Indexing|Isolation|Integrity|Immutability", 1, "Isolation: concurrent transactions don't see each other's partial work."],
    ["rd2", 0.4, 1.4, "A transaction reads a row twice and gets different values. This is:", "Dirty read|Non-repeatable read|Phantom read|Deadlock", 1, "Another committed transaction changed the row between the two reads."],
    ["rd3", 1.5, 1.3, "An index on `(a, b)` can efficiently serve a query filtering only on:", "b|a|Both independently|Neither", 1, "Composite indexes are usable left-to-right; filtering on b alone can't seek."],
  ],
  "query-optimization": [
    ["qo1", 0.6, 1.4, "`EXPLAIN` shows 'Seq Scan' on a large filtered table. First thing to check:", "Server RAM|Whether a usable index exists on the predicate|Network latency|Client driver", 1, "A sequential scan on a selective predicate usually means a missing or unusable index."],
    ["qo2", 1.6, 1.3, "Wrapping a column in a function (`WHERE LOWER(email)=?`) typically:", "Speeds it up|Prevents the index on `email` from being used|Has no effect|Forces a hash join", 1, "The expression isn't the indexed value — you need a functional/expression index."],
  ],
  caching: [
    ["ca1", -0.3, 1.3, "Cache-aside (lazy loading) means:", "Write to cache first|Read cache, on miss read DB and populate cache|Never evict|Cache everything up front", 1, "The app checks the cache, falls back to the source, then fills the cache."],
    ["ca2", 1.1, 1.4, "Thundering herd on cache expiry is best mitigated by:", "Longer TTL only|Jittered TTLs plus a lock/single-flight on refresh|Disabling the cache|Bigger DB", 1, "Randomised expiry plus single-flight prevents thousands of simultaneous recomputes."],
  ],
  authentication: [
    ["au1", -0.6, 1.2, "A JWT's payload is:", "Encrypted|Base64url-encoded and readable by anyone|Hashed|Compressed only", 1, "Signed ≠ encrypted. Never put secrets in a JWT payload."],
    ["au2", 0.8, 1.4, "Why keep access tokens short-lived with a refresh token?", "Smaller payload|Limits the damage window if a token leaks|Faster parsing|Required by HTTP", 1, "Short expiry bounds the blast radius; refresh tokens can be revoked server-side."],
  ],
  "backend-security": [
    ["bs1", -0.2, 1.3, "The correct defence against SQL injection:", "Escaping quotes manually|Parameterised queries / prepared statements|Hiding error messages|Using NoSQL", 1, "Parameterisation separates code from data so input can never become SQL."],
    ["bs2", 1.0, 1.4, "Storing passwords: which is acceptable?", "SHA-256|MD5 with salt|bcrypt/argon2 with a per-user salt|AES-encrypted", 2, "Password hashing must be deliberately slow and memory-hard — bcrypt, scrypt or argon2."],
  ],
  "system-design": [
    ["sd1", -0.2, 1.3, "Horizontal scaling means:", "Bigger machine|More machines behind a balancer|Faster disk|More threads", 1, "Scale out by adding nodes; scale up by growing one node."],
    ["sd2", 0.8, 1.4, "CAP says: during a network partition you must choose between:", "Cost and speed|Consistency and availability|Caching and persistence|SQL and NoSQL", 1, "Partition tolerance is mandatory on a network, so you trade C against A."],
    ["sd3", 1.7, 1.3, "A write-heavy service hits DB limits. Which helps writes, not reads?", "Read replicas|Sharding by key|A CDN|A read-through cache", 1, "Replicas and caches scale reads; sharding distributes the write load."],
  ],
  testing: [
    ["te1", -1.1, 1.2, "A unit test should:", "Hit the real database|Test one unit in isolation, fast and deterministically|Run only in production|Cover the whole app", 1, "Isolation and speed are what make unit tests worth running on every save."],
    ["te2", 0.4, 1.4, "The test pyramid recommends:", "Mostly E2E|Many unit, fewer integration, fewest E2E|Only integration|Equal thirds", 1, "Cheap fast tests at the base; slow brittle E2E kept to critical journeys."],
    ["te3", 1.3, 1.3, "A test passes alone but fails in the suite. Most likely:", "Bad assertion|Shared mutable state or test-order dependence|Slow CI|Wrong matcher", 1, "Leaked global state between tests is the classic cause of order-dependent flakes."],
  ],
  oop: [
    ["oo1", -1.1, 1.2, "Encapsulation means:", "Many forms|Hiding internal state behind an interface|Copying classes|Multiple inheritance", 1, "Internals stay private; interaction happens through a defined surface."],
    ["oo2", 0.3, 1.4, "The 'L' in SOLID (Liskov) requires:", "Small interfaces|A subtype to be usable anywhere its base type is|One reason to change|Dependency injection", 1, "Substituting a subclass must not break the caller's expectations."],
    ["oo3", 1.2, 1.3, "Composition is often preferred over inheritance because:", "It's faster|It avoids rigid hierarchies and allows behaviour to change at runtime|Inheritance is deprecated|It uses less memory", 1, "Composition keeps coupling low and behaviour swappable."],
  ],
  "linux-cli": [
    ["lx1", -1.6, 1.1, "Which lists files including hidden ones?", "ls -l|ls -a|ls -r|ls -s", 1, "`-a` includes dotfiles."],
    ["lx2", -0.3, 1.3, "`chmod 755 file` gives the owner:", "Read only|Read, write, execute|Write only|No access", 1, "7 = rwx for owner; 5 = r-x for group and others."],
    ["lx3", 0.9, 1.4, "`ps aux | grep node | awk '{print $2}' | xargs kill` does what?", "Lists node processes|Kills every process matching 'node' by PID|Restarts node|Nothing", 1, "It extracts the PID column and passes it to kill."],
  ],
  "bash-scripting": [
    ["sh1", 0.2, 1.3, "`set -euo pipefail` at the top of a script:", "Enables debug logs|Exits on error, undefined vars, and failed pipes|Runs it faster|Forces sudo", 1, "It turns silent failures into loud ones — standard for production scripts."],
  ],
  docker: [
    ["dk1", -1.2, 1.2, "A Docker image is:", "A running process|An immutable layered filesystem + metadata|A VM|A network", 1, "Containers are running instances of immutable images."],
    ["dk2", 0.3, 1.4, "Why order Dockerfile instructions with dependencies before source copy?", "Readability|To maximise layer cache hits on rebuilds|Smaller base|Security", 1, "Layers invalidate downward — putting rarely-changing steps first keeps the cache warm."],
    ["dk3", 1.3, 1.3, "A multi-stage build primarily:", "Runs faster|Drops build toolchains from the final image, shrinking it|Enables GPUs|Adds logging", 1, "You compile in one stage and copy only artefacts into a slim runtime stage."],
  ],
  kubernetes: [
    ["k81", 0.2, 1.3, "The smallest deployable unit in Kubernetes:", "Container|Pod|Node|Deployment", 1, "A Pod wraps one or more co-scheduled containers sharing network and storage."],
    ["k82", 1.4, 1.3, "A pod is CrashLoopBackOff. First diagnostic:", "Scale the deployment|`kubectl logs --previous` and describe the pod for events|Restart the node|Add CPU", 1, "Previous-container logs plus events usually name the failure directly."],
  ],
  "ci-cd": [
    ["cc1", -0.6, 1.2, "Continuous Integration means:", "Deploying daily|Merging and automatically testing small changes frequently|Having a staging server|Writing docs", 1, "CI is about frequent integration verified by an automated build and test run."],
    ["cc2", 0.9, 1.4, "A blue-green deployment gives you:", "Lower cost|Near-instant rollback by switching traffic back|Fewer tests|Smaller images", 1, "Two identical environments mean rollback is a routing change, not a redeploy."],
  ],
  aws: [
    ["aw1", -1.0, 1.2, "S3 is best described as:", "A relational database|Object storage|A VM service|A load balancer", 1, "S3 stores objects in buckets with HTTP access, not blocks or rows."],
    ["aw2", 0.4, 1.4, "An EC2 instance in a private subnet needs outbound internet. You use:", "Internet Gateway directly|NAT Gateway|VPC Peering|Direct Connect", 1, "A NAT gateway in a public subnet gives egress without inbound exposure."],
    ["aw3", 1.5, 1.3, "Least-privilege IAM means:", "One admin role for all|Grant only the specific actions and resources needed|Disable MFA|Use root for automation", 1, "Scope permissions tightly by action and resource ARN, and never use root keys."],
  ],
  networking: [
    ["nw1", -1.3, 1.1, "DNS translates:", "IP to MAC|Domain names to IP addresses|HTTP to HTTPS|Ports to processes", 1, "DNS is the name-to-address directory of the internet."],
    ["nw2", -0.2, 1.3, "TCP differs from UDP because TCP:", "Is faster|Guarantees ordered, reliable delivery|Has no headers|Is connectionless", 1, "TCP adds handshakes, ordering, retransmission and flow control."],
    ["nw3", 1.1, 1.4, "A user gets an intermittent 504 Gateway Timeout. The failure is:", "In their browser|Upstream — the gateway didn't get a timely response from the backend|DNS only|TLS only", 1, "504 means the proxy reached the gateway but the upstream response timed out."],
  ],
  monitoring: [
    ["mo1", 0.1, 1.3, "The three pillars of observability:", "CPU, RAM, disk|Metrics, logs, traces|Alerts, dashboards, reports|Uptime, latency, cost", 1, "Metrics aggregate, logs narrate, traces connect a request across services."],
    ["mo2", 1.2, 1.3, "A good alert should be:", "Fired for every anomaly|Actionable and tied to user-visible symptoms|Based on CPU only|Sent to everyone", 1, "Symptom-based, actionable alerts prevent pager fatigue."],
  ],
  "math-stats": [
    ["ms1", -1.3, 1.1, "The mean of 2, 4, 4, 10 is:", "4|5|6|4.5", 1, "20 / 4 = 5."],
    ["ms2", -0.3, 1.3, "A p-value of 0.03 at α = 0.05 means:", "The hypothesis is proven|You reject the null at that threshold|The effect is large|The sample is biased", 1, "It is evidence against the null at your chosen threshold — not proof, and not an effect size."],
    ["ms3", 0.6, 1.4, "Standard deviation measures:", "Central tendency|Spread around the mean|Skew|Sample size", 1, "It's the typical distance of observations from the mean."],
    ["ms4", 1.5, 1.3, "Correlation of 0 between X and Y implies:", "Independence|No *linear* relationship; a non-linear one may exist|Causation|Equal variance", 1, "Pearson correlation only captures linear association."],
  ],
  pandas: [
    ["pd1", -0.9, 1.2, "`df.head()` returns:", "Column names|The first 5 rows|Summary statistics|The index", 1, "head() previews the leading rows (5 by default)."],
    ["pd2", 0.2, 1.4, "`df.groupby('city')['sales'].mean()` returns:", "A single number|Mean sales per city|All rows|A pivot table", 1, "Split-apply-combine: group by city, aggregate sales with mean."],
    ["pd3", 1.2, 1.3, "A `SettingWithCopyWarning` usually means:", "Out of memory|You may be assigning to a view instead of the original frame|Wrong dtype|Index mismatch", 1, "Chained indexing can target a copy; use `.loc[]` for an explicit assignment."],
  ],
  "data-analysis": [
    ["da1", -0.8, 1.2, "Median is preferred over mean when the data:", "Is normal|Has strong outliers or skew|Is categorical|Is small", 1, "The median resists extreme values that drag the mean."],
    ["da2", 0.3, 1.4, "Signups dipped 20% on one day. The first thing a good analyst checks:", "Rebuild the model|Whether the tracking/pipeline broke that day|Email the CEO|Change the metric", 1, "Instrumentation failure is the most common cause of a sudden isolated dip."],
    ["da3", 1.3, 1.3, "Simpson's paradox is when:", "Data is missing|A trend in aggregate reverses within subgroups|Outliers dominate|Correlation is zero", 1, "Aggregation can hide or flip a relationship present in every segment."],
  ],
  "data-visualization": [
    ["dv1", -0.6, 1.2, "Best chart for a part-to-whole comparison across 8 categories:", "Pie chart|Horizontal bar chart|Line chart|Scatter plot", 1, "Humans compare lengths far better than angles — bars beat pies past ~3 slices."],
    ["dv2", 0.9, 1.4, "Truncating a bar chart's y-axis at a non-zero value:", "Is best practice|Exaggerates differences and misleads|Saves space safely|Is required for log data", 1, "Bar length encodes magnitude, so the baseline must be zero."],
  ],
  excel: [
    ["ex1", -1.2, 1.1, "`VLOOKUP` is limited because it:", "Is slow only|Can't look left of the lookup column|Can't use ranges|Needs VBA", 1, "VLOOKUP searches rightward only; INDEX/MATCH or XLOOKUP removes that limit."],
    ["ex2", 0.4, 1.3, "A pivot table is best for:", "Writing macros|Fast aggregation and cross-tabulation of a table|Charting formulas|Data entry", 1, "Pivot tables summarise and cross-tab without writing formulas."],
  ],
  "power-bi": [
    ["pb1", 0.0, 1.3, "In Power BI, a measure differs from a calculated column because it:", "Stores values per row|Is evaluated at query time in the current filter context|Is faster to type|Can't use DAX", 1, "Measures are contextual and computed on demand; columns materialise per row."],
    ["pb2", 1.2, 1.3, "A star schema in Power BI is preferred because:", "It looks neat|Filter propagation and compression work best with fact/dimension separation|It needs fewer tables|DAX requires it", 1, "VertiPaq compression and one-way filtering are tuned for star schemas."],
  ],
  etl: [
    ["et1", -0.3, 1.3, "Idempotent pipeline runs matter because:", "They're faster|A re-run after failure must not duplicate or corrupt data|They use less storage|They need no scheduler", 1, "Retries are inevitable; idempotency makes them safe."],
    ["et2", 1.1, 1.4, "Incremental loading by watermark means:", "Reloading everything nightly|Processing only records newer than the last successful run|Random sampling|Streaming only", 1, "You track a high-water mark (e.g. updated_at) and pull the delta."],
  ],
  "machine-learning": [
    ["ml1", -1.4, 1.1, "Supervised learning requires:", "No data|Labelled examples|Only images|A GPU", 1, "You learn a mapping from inputs to known target labels."],
    ["ml2", -0.5, 1.3, "Overfitting means the model:", "Underperforms on train|Memorises training data and generalises poorly|Is too small|Has no features", 1, "Low training error with high validation error is the signature."],
    ["ml3", 0.3, 1.4, "Regularisation (L1/L2) primarily:", "Speeds up training|Penalises large weights to reduce variance|Adds features|Balances classes", 1, "It constrains model complexity to trade a little bias for a lot less variance."],
    ["ml4", 1.1, 1.5, "You split data randomly for a time-series forecast. The problem:", "Too slow|Future information leaks into training|Classes imbalance|No problem", 1, "Temporal order must be preserved — use a forward-chaining split."],
    ["ml5", 1.9, 1.3, "99% accuracy on a dataset with 1% fraud tells you:", "The model is excellent|Almost nothing — predicting 'not fraud' always scores 99%|Recall is high|It's overfit", 1, "With extreme imbalance, use precision/recall, PR-AUC or cost-weighted metrics."],
  ],
  "model-evaluation": [
    ["me1", -0.6, 1.2, "Precision answers:", "Of actual positives, how many did we catch?|Of predicted positives, how many were right?|Overall correctness|Error spread", 1, "Precision = TP / (TP + FP). Recall is the other one."],
    ["me2", 0.4, 1.4, "For a cancer screening model you would prioritise:", "Precision|Recall|Accuracy|Training speed", 1, "A missed case (false negative) is far costlier than a false alarm."],
    ["me3", 1.0, 1.4, "A validation set exists to:", "Add training data|Tune hyperparameters without touching the test set|Measure final performance|Balance classes", 1, "Touching test data during tuning leaks information and inflates your estimate."],
    ["me4", 1.7, 1.3, "Train 0.92 / Val 0.90 / Prod 0.61. Most likely cause:", "Overfitting|Distribution shift between training data and production traffic|Too few epochs|Bad random seed", 1, "A clean train/val gap with a prod collapse points at data drift or train/serve skew."],
  ],
  "feature-engineering": [
    ["fe1", 0.2, 1.3, "One-hot encoding a 50,000-category ID column tends to:", "Improve accuracy|Explode dimensionality and overfit; use target/hash/embedding encoding|Reduce memory|Fix imbalance", 1, "High-cardinality categoricals need a smarter encoding than one-hot."],
    ["fe2", 1.3, 1.3, "Computing a feature using the full dataset before splitting causes:", "Faster training|Data leakage — the split is contaminated by test statistics|Underfitting|Nothing", 1, "Fit scalers/encoders on train only, then transform val/test."],
  ],
  "deep-learning": [
    ["dl1", -0.4, 1.2, "An activation function's job:", "Normalise inputs|Introduce non-linearity|Shuffle data|Reduce parameters", 1, "Without it, stacked linear layers collapse into a single linear map."],
    ["dl2", 0.6, 1.4, "Dropout reduces overfitting by:", "Removing data|Randomly deactivating units during training|Lowering the learning rate|Adding layers", 1, "It prevents co-adaptation, acting like an ensemble of sub-networks."],
    ["dl3", 1.5, 1.3, "Transformers replaced RNNs for long sequences mainly because:", "Fewer parameters|Self-attention is parallelisable and models long-range dependencies directly|They need less data|They're older", 1, "Attention removes the sequential bottleneck and the vanishing-gradient path length."],
  ],
  nlp: [
    ["nl1", -0.2, 1.3, "Tokenisation is:", "Encrypting text|Splitting text into model-sized units|Translating|Removing stopwords", 1, "Subword tokenisers turn text into the integer ids a model consumes."],
    ["nl2", 1.0, 1.4, "Embeddings place similar meanings:", "Far apart|Close together in vector space|In the same string|In one dimension", 1, "Semantic proximity becomes geometric proximity — that's what makes retrieval work."],
  ],
  "computer-vision": [
    ["cv1", 0.0, 1.3, "A convolution layer is useful for images because it:", "Flattens pixels|Shares weights to detect local patterns translation-invariantly|Sorts pixels|Removes colour", 1, "Weight sharing plus locality is the right prior for images."],
    ["cv2", 1.2, 1.3, "Your detector works in the lab, fails on the factory floor. Most likely:", "Wrong architecture|Domain shift — lighting, angle and sensor differ from training data|Too many epochs|Bad loss", 1, "Collect in-situ data and augment for the real distribution."],
  ],
  "generative-ai": [
    ["ga1", -0.7, 1.2, "An LLM hallucination is:", "A crash|Fluent, confident output that is factually wrong|A slow response|A refusal", 1, "The model optimises for plausible continuations, not verified truth."],
    ["ga2", 0.3, 1.4, "Temperature = 0 makes generation:", "Random|Deterministic/greedy|Longer|Faster only", 1, "It removes sampling randomness — useful for extraction and evals."],
    ["ga3", 1.2, 1.4, "The context window limits:", "Model size|How many tokens of prompt + output the model can attend to at once|Training data|Vocabulary", 1, "Everything the model 'knows' in the moment must fit the window."],
  ],
  "prompt-engineering": [
    ["pe1", -0.5, 1.2, "Few-shot prompting means:", "Short prompts|Including worked examples in the prompt|Fine-tuning|Using fewer tokens", 1, "Examples teach format and edge-case handling in-context."],
    ["pe2", 0.6, 1.4, "The most reliable way to get strictly valid JSON out of a model:", "Ask politely|Constrain with a schema / structured-output mode and validate+retry|Raise temperature|Longer prompt", 1, "Enforce the contract mechanically; never trust free-form text to be parseable."],
    ["pe3", 1.4, 1.3, "Before shipping a prompt change, the professional move is to:", "Eyeball three outputs|Run it against a held-out eval set with scored criteria|Ask a colleague|Increase max tokens", 1, "Prompts are code — they need regression tests."],
  ],
  "llm-engineering": [
    ["le1", 0.1, 1.3, "The biggest driver of LLM feature cost is usually:", "Model name|Tokens processed (prompt + output) per request|Network|Storage", 1, "Cost scales with tokens — context trimming and caching are the main levers."],
    ["le2", 0.9, 1.4, "Streaming responses mainly improve:", "Accuracy|Perceived latency|Token cost|Determinism", 1, "Time-to-first-token is what users feel; total time barely changes."],
    ["le3", 1.6, 1.3, "Your agent occasionally calls a tool with malformed arguments. Best fix:", "Retry forever|Validate against the tool schema, return a typed error to the model, and cap retries|Raise temperature|Remove the tool", 1, "Give the model a structured error it can repair, with a bounded retry loop."],
  ],
  rag: [
    ["rg1", -0.2, 1.3, "RAG exists primarily to:", "Make models smaller|Ground answers in retrieved source data|Speed up training|Replace embeddings", 1, "Retrieval injects authoritative context the model never memorised."],
    ["rg2", 0.7, 1.4, "Chunk size matters because:", "It changes the model|Too large dilutes relevance, too small loses context|It sets temperature|It picks the DB", 1, "Chunking is a retrieval-precision vs context-completeness trade-off."],
    ["rg3", 1.5, 1.3, "Retrieval returns the right documents but answers are still wrong. Likely cause:", "Bad embeddings|Ranking/context assembly — the right chunk isn't surviving into the prompt|Slow DB|Wrong model", 1, "Re-ranking and context budgeting matter as much as recall."],
  ],
  "vector-db": [
    ["vd1", -0.1, 1.3, "Cosine similarity measures:", "Vector length|Angle between vectors|Euclidean distance|Dot product only", 1, "It compares direction, making it robust to magnitude differences."],
    ["vd2", 1.1, 1.3, "An ANN index (HNSW/IVF) trades:", "Memory for CPU|A little recall for a lot of speed|Accuracy for storage|Nothing", 1, "Approximate search gives sub-linear latency at slightly imperfect recall."],
  ],
  mlops: [
    ["mp1", 0.3, 1.3, "Model drift means:", "The code changed|Production data distribution moved away from training data|The server restarted|Weights corrupted", 1, "The world changes; yesterday's model silently gets worse."],
    ["mp2", 1.3, 1.3, "A feature store mainly solves:", "GPU cost|Train/serve skew by sharing one feature definition|Labelling|Model size", 1, "The same transformation code and values serve both training and inference."],
  ],
  "ai-agents": [
    ["ag1", 0.4, 1.3, "Function/tool calling lets a model:", "Train itself|Request a typed external action the app executes|Write to disk directly|Skip the context window", 1, "The model emits a structured call; your code runs it and returns the result."],
    ["ag2", 1.4, 1.3, "The main safety control in an agent loop is:", "A longer prompt|Bounded steps, scoped permissions and human confirmation on irreversible actions|More tools|Higher temperature", 1, "Constrain the blast radius; don't rely on the model's judgement alone."],
  ],
  "ai-ethics": [
    ["ae1", 0.2, 1.3, "A hiring model trained on historical hires can:", "Be inherently fair|Reproduce and amplify past bias in the data|Ignore protected attributes automatically|Never be audited", 1, "Removing the label doesn't remove the proxy variables that encode it."],
  ],
  "security-fundamentals": [
    ["sf1", -1.1, 1.2, "The CIA triad is:", "Control, Integrity, Access|Confidentiality, Integrity, Availability|Cipher, Identity, Audit|Compliance, Isolation, Auth", 1, "Those three properties define what security is protecting."],
    ["sf2", 0.1, 1.3, "Defence in depth means:", "One strong firewall|Multiple independent layers so one failure isn't fatal|Encrypting everything|Air-gapping", 1, "Assume any single control will eventually fail."],
    ["sf3", 1.2, 1.3, "Phishing succeeds mostly because it exploits:", "Weak TLS|Human trust and urgency|Open ports|Old CPUs", 1, "It's a social attack; technical controls only reduce the blast radius."],
  ],
  "app-security": [
    ["as1", 0.3, 1.3, "XSS is prevented primarily by:", "HTTPS|Context-aware output encoding and a strict CSP|Rate limiting|Hashing", 1, "Never inject untrusted data into HTML/JS contexts unencoded."],
    ["as2", 1.3, 1.3, "An IDOR vulnerability means:", "Injection|Object references aren't authorised server-side, so changing an id exposes others' data|Weak TLS|Open redirect", 1, "Authorisation must be checked per object, not just per endpoint."],
  ],
  pentesting: [
    ["pt1", 0.2, 1.3, "The first phase of an authorised engagement is:", "Exploitation|Scoping and written authorisation|Reporting|Privilege escalation", 1, "Without a signed scope you are not a pentester, you are an attacker."],
    ["pt2", 1.2, 1.3, "Chaining a low-severity info leak with a medium auth flaw can:", "Never matter|Produce a critical finding|Only affect staging|Reduce severity", 1, "Real-world risk comes from chains, which is why context matters in reports."],
  ],
  "ui-design": [
    ["ui1", -1.0, 1.2, "Visual hierarchy is created mainly through:", "More colours|Size, weight, contrast and spacing|More borders|Animation", 1, "Hierarchy tells the eye what to read first."],
    ["ui2", 0.2, 1.4, "Whitespace in an interface:", "Wastes screen|Groups related elements and improves scannability|Should be minimised|Is only decorative", 1, "Proximity is a grouping signal — space is structure."],
    ["ui3", 1.1, 1.4, "A 4.5:1 contrast ratio is the WCAG AA minimum for:", "Large headings|Normal body text|Icons only|Decorative images", 1, "Large text needs 3:1; normal text needs 4.5:1."],
  ],
  figma: [
    ["fg1", -0.4, 1.2, "Auto Layout in Figma mainly provides:", "Version control|Responsive frames that resize and reflow with content|Code export|Animation", 1, "It's flexbox for design frames."],
    ["fg2", 0.9, 1.3, "Components and variants exist to:", "Reduce file size only|Make one source of truth reusable with controlled states|Replace pages|Export PNGs", 1, "Change the main component and every instance updates."],
  ],
  "ux-research": [
    ["ur1", -0.5, 1.2, "A leading question is a problem because it:", "Takes longer|Biases the participant toward your hypothesis|Is informal|Needs recording", 1, "You get the answer you planted, not the truth."],
    ["ur2", 0.5, 1.4, "Qualitative interviews are best for discovering:", "Statistical significance|Why users behave the way they do|Conversion rates|Market size", 1, "Qual explains mechanism; quant measures magnitude."],
    ["ur3", 1.3, 1.3, "Nielsen's finding that ~5 users reveal most usability problems applies to:", "Surveys|Qualitative usability testing per user segment|A/B tests|Market sizing", 1, "It's about diminishing returns in qualitative problem discovery, not measurement."],
  ],
  "usability-testing": [
    ["ut1", 0.3, 1.3, "During a usability test, when a participant gets stuck you should:", "Show them immediately|Wait and ask what they expected to happen|End the session|Change the task", 1, "Their struggle is the data; rescuing them destroys it."],
  ],
  "product-thinking": [
    ["pr1", -0.6, 1.2, "A good problem statement describes:", "The feature to build|The user, their context and the pain, without prescribing a solution|The tech stack|The deadline", 1, "Jumping to solution space too early is the most common PM failure."],
    ["pr2", 0.4, 1.4, "A stakeholder demands a feature. The strongest PM response:", "Build it|Ask what outcome it's meant to produce and what evidence exists|Refuse|Escalate", 1, "Convert requests into problems and success criteria."],
    ["pr3", 1.3, 1.3, "RICE scoring prioritises by:", "Revenue only|Reach × Impact × Confidence ÷ Effort|Team preference|Deadline order", 1, "It makes assumptions explicit and comparable rather than objective."],
  ],
  "metrics-analytics": [
    ["mt1", -0.3, 1.3, "A North Star metric should:", "Be easy to grow|Capture the value users actually receive|Be revenue|Be a vanity count", 1, "It aligns teams on delivered value, not activity."],
    ["mt2", 0.6, 1.4, "DAU rose 30% but retention fell. Most likely:", "Product improved|An acquisition spike brought low-intent users|Tracking broke|Nothing", 1, "Growth in top-of-funnel can mask a worsening product experience."],
    ["mt3", 1.4, 1.3, "Your A/B test hits significance on day 2 of a planned 14-day run. You should:", "Ship immediately|Continue — stopping early inflates false positives (peeking)|Restart|Double traffic", 1, "Optional stopping without a sequential-testing correction breaks your error rate."],
  ],
  "ab-testing": [
    ["ab1", 0.4, 1.3, "Statistical power is the probability of:", "A false positive|Detecting a real effect of a given size|Being significant|Random assignment", 1, "Power = 1 − β; underpowered tests produce inconclusive, not negative, results."],
    ["ab2", 1.3, 1.3, "Running 20 metrics on one experiment at α = 0.05 means:", "Nothing changes|You expect ~1 false positive by chance; correct for multiple comparisons|Higher power|Better precision", 1, "Multiple-comparison correction or a pre-registered primary metric is required."],
  ],
  "agile-scrum": [
    ["ag_1", -0.8, 1.2, "A sprint retrospective is for:", "Demoing to clients|The team improving its own process|Assigning blame|Estimating", 1, "Retro inspects the process; review inspects the product."],
    ["ag_2", 0.5, 1.3, "Story points estimate:", "Hours|Relative size/complexity|Developer skill|Priority", 1, "Points are relative effort so velocity can be measured without false precision."],
  ],
  requirements: [
    ["rq1", -0.2, 1.3, "Good acceptance criteria are:", "Vague so engineers are free|Testable and unambiguous|Written after release|Only verbal", 1, "If you can't write a test from it, it isn't acceptance criteria."],
    ["rq2", 1.1, 1.3, "A non-functional requirement is:", "Login works|p95 latency under 300ms at 1k RPS|A new button|A bug fix", 1, "NFRs cover performance, security, availability and other qualities of the system."],
  ],
  communication: [
    ["cm1", -0.9, 1.2, "Writing an update for a busy executive, you should lead with:", "Background|The conclusion and the ask|Methodology|A timeline", 1, "Bottom line up front — detail goes below for those who want it."],
    ["cm2", 0.7, 1.3, "You will miss a deadline. The professional move:", "Wait and hope|Flag early with impact, cause and a revised plan|Blame dependencies|Work the weekend silently", 1, "Early, specific escalation preserves trust and gives others options."],
  ],
  "technical-writing": [
    ["tw1", 0.2, 1.3, "A README's most valuable first section is:", "Contributor list|What it is and how to run it in under a minute|Licence|Architecture essay", 1, "Reduce time-to-first-success; everything else can follow."],
  ],
  interviewing: [
    ["iv1", -0.4, 1.2, "The STAR method structures an answer as:", "Skill, Tool, Action, Result|Situation, Task, Action, Result|Story, Theme, Answer, Reason|Setup, Test, Analyse, Report", 1, "It keeps behavioural answers concrete and bounded."],
    ["iv2", 0.8, 1.3, "In a system design interview, you should start by:", "Naming databases|Clarifying requirements, scale and constraints|Drawing microservices|Discussing languages", 1, "Unstated assumptions are the most common reason strong candidates fail."],
  ],
  "portfolio-building": [
    ["pf_1", -0.3, 1.2, "The strongest portfolio project signal is:", "A tutorial clone|A deployed project with a clear problem, your decisions documented, and real usage|Many repos|A long README", 1, "Depth, deployment and documented reasoning beat quantity every time."],
  ],
  java: [
    ["jv1", -1.0, 1.2, "In Java, `String` objects are:", "Mutable|Immutable|Primitives|Always null", 1, "Every 'modification' creates a new String instance."],
    ["jv2", 0.3, 1.4, "`==` on two `String` objects compares:", "Content|References|Length|Hash codes", 1, "Use `.equals()` for content; `==` compares object identity."],
    ["jv3", 1.3, 1.3, "`HashMap` vs `ConcurrentHashMap` in a multithreaded service:", "Identical|HashMap can corrupt or loop under concurrent writes|HashMap is thread-safe|ConcurrentHashMap is slower always", 1, "Unsynchronised HashMap resizing under concurrency is a classic production failure."],
  ],
  kotlin: [
    ["kt1", 0.0, 1.3, "Kotlin's `?.` safe-call operator:", "Throws on null|Returns null instead of throwing when the receiver is null|Asserts non-null|Casts", 1, "It short-circuits the call chain when the receiver is null."],
  ],
  "android-dev": [
    ["an1", 0.2, 1.3, "Work that must survive a configuration change (rotation) belongs in:", "The Activity|A ViewModel|onCreate only|A static field", 1, "ViewModels outlive configuration changes by design."],
    ["an2", 1.2, 1.3, "An ANR is triggered when:", "The app crashes|The main thread is blocked too long|Memory is low|A service stops", 1, "Blocking the UI thread past the watchdog threshold produces Application Not Responding."],
  ],
  "react-native": [
    ["rn1", 0.3, 1.3, "React Native renders using:", "A WebView|Actual native platform views|Canvas only|SVG", 1, "JS drives real native components, which is why it feels native."],
  ],
  cpp: [
    ["cp1", 0.2, 1.3, "`std::vector` guarantees:", "Linked storage|Contiguous storage with amortised O(1) push_back|O(1) insert anywhere|Fixed size", 1, "Contiguity is why it's cache-friendly; growth reallocates geometrically."],
    ["cp2", 1.4, 1.3, "A dangling pointer arises when:", "You use nullptr|You dereference memory that has been freed|You use references|You use const", 1, "Lifetime outlives the allocation — smart pointers exist to prevent this."],
  ],
  go: [
    ["go1", 0.4, 1.3, "A goroutine is:", "An OS thread|A lightweight routine multiplexed onto OS threads by the runtime|A process|A coroutine library", 1, "The scheduler maps many goroutines onto few threads cheaply."],
  ],
  nextjs: [
    ["nx1", 0.1, 1.3, "In the Next.js App Router, a component is a Server Component by default unless:", "It's in /app|It has 'use client' at the top|It imports React|It's async", 1, "The 'use client' directive opts a module into the client bundle."],
    ["nx2", 1.2, 1.3, "Server Components help performance mainly by:", "Caching CSS|Keeping data-fetching and heavy deps off the client bundle|Using WebSockets|Prefetching images", 1, "Less JavaScript shipped means faster hydration and interaction."],
  ],
  "state-management": [
    ["sm1", 0.3, 1.3, "Lifting state up is appropriate when:", "State is global|Two sibling components must stay in sync|You use Redux|Performance drops", 1, "Move state to the nearest common ancestor before reaching for a library."],
  ],
  "web-performance": [
    ["wp1", 0.4, 1.3, "Largest Contentful Paint measures:", "Total load time|When the largest visible element renders|JS parse time|Server latency", 1, "LCP proxies 'when did the page look useful'."],
    ["wp2", 1.3, 1.3, "Cumulative Layout Shift is usually caused by:", "Slow JS|Images/ads without reserved dimensions|Large CSS|HTTP/2", 1, "Reserve space with width/height or aspect-ratio to stop content jumping."],
  ],
  accessibility: [
    ["a11", 0.2, 1.3, "A clickable `<div>` with an onClick handler is inaccessible mainly because:", "It's slow|It isn't keyboard focusable or announced as a control|CSS breaks|It needs an id", 1, "Use a real <button>, or add role, tabindex and key handlers."],
  ],
};

export const QUESTIONS: Question[] = Object.entries(BANK).flatMap(([skillId, items]) =>
  items.map(([id, b, a, stem, options, answer, why]) => ({
    id: `${skillId}__${id}`,
    skillId,
    b,
    a,
    stem,
    options: options.split("|"),
    answer,
    why,
  })),
);

export const QUESTIONS_BY_SKILL = QUESTIONS.reduce<Record<string, Question[]>>((acc, q) => {
  (acc[q.skillId] ||= []).push(q);
  return acc;
}, {});

/** Skills we can actually verify with the current item bank. */
export const TESTABLE_SKILLS = Object.keys(QUESTIONS_BY_SKILL).filter(
  (s) => QUESTIONS_BY_SKILL[s].length > 0,
);

export function getQuestion(id: string): Question | undefined {
  return QUESTIONS.find((q) => q.id === id);
}
