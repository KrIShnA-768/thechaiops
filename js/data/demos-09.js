/* Stage 9: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '9-1': { title: 'A wish, and who makes it true', intro: 'You say what you want. You never say how.', stops: ['You', 'API server', 'Scheduler', 'Node'], runs: [
    ['Three cooks, please', [[0, 'I want three copies of the API.'], [1, 'I write the wish down.'], [2, 'The left node has room. The right one too.'], [3, 'I start the containers.', 'good']]],
    ['A server dies at midnight', [[3, 'I am broken. One copy is gone.', 'bad'], [1, 'The wish says three. I see two.'], [2, 'The other node has room.'], [3, 'Three copies again. Nobody had to wake up.', 'good']]],
    ['Without Kubernetes', [[3, 'I am broken.', 'bad'], [0, 'I sleep. I do not know it.', 'bad'], [0, 'At 8 o\'clock I start the container by hand.', 'bad']]]
  ] },
  '9-2': { title: 'The doctor asks in the right order', intro: 'A pod is ill. Four questions find the reason.', stops: ['get', 'describe', 'logs', 'You'], runs: [
    ['A wrong image', [[0, 'ImagePullBackOff'], [1, 'Event: chaicart:9.9 does not exist.', 'bad'], [2, 'Empty. The program never started.'], [3, 'I correct the tag.', 'good']]],
    ['A crash', [[0, 'CrashLoopBackOff, 5 restarts'], [1, 'Event: restarting failed container.'], [2, 'ValueError: PORT is "tea".', 'bad'], [3, 'I correct the setting.', 'good']]],
    ['No room', [[0, 'Pending, for ten minutes'], [1, 'Event: 0/2 nodes, Insufficient cpu.', 'bad'], [3, 'I ask for less CPU, or add a node.', 'good']]]
  ] },
  '9-3': { title: 'New uniforms, one waiter at a time', intro: 'Three pods get a new version, while guests are eating.', stops: ['Old pods', 'New pods', 'Guests'], runs: [
    ['A good version', [[1, 'One new pod starts.'], [1, 'It is ready.', 'good'], [0, 'One old pod goes home.'], [1, 'Again, until three are new.'], [2, 'We have felt nothing.', 'good']]],
    ['A bad version', [[1, 'One new pod starts.'], [1, 'It does not get ready.', 'bad'], [0, 'So we three stay.', 'good'], [2, 'We have felt nothing.', 'good'], [1, 'rollout undo: I go home again.']]],
    ['All at once, by hand', [[0, 'All three are stopped.', 'bad'], [2, 'The shop is closed!', 'bad'], [1, 'We start. Just a moment...']]]
  ] },
  '9-4': { title: 'One phone number, many workers', intro: 'The web page always calls the same name: api.', stops: ['Web page', 'Service api', 'Pod 1', 'Pod 2'], runs: [
    ['A normal call', [[0, 'http://api/menu, please.'], [1, 'Label app=api: I have two pods.'], [3, 'Here is the menu.', 'good']]],
    ['A worker is gone', [[2, 'I stop. Goodbye.', 'bad'], [1, 'I take pod 1 off my list.'], [0, 'http://api/menu, please.'], [3, 'Here is the menu.', 'good']]],
    ['A typing mistake', [[1, 'I search for app=apy.'], [2, 'My label is app=api.'], [3, 'Mine too.'], [1, 'Nobody is behind me.', 'bad'], [0, 'Connection refused!', 'bad']]]
  ] },
  '9-5': { title: 'The note and the envelope', intro: 'The image stays the same. The settings come from outside.', stops: ['ConfigMap', 'Secret', 'Pod'], runs: [
    ['The start', [[0, 'VERSION is festival-1.'], [1, 'Here is the password, in an envelope.'], [2, 'I read both, and start.', 'good']]],
    ['The note changes', [[0, 'VERSION is now festival-2.'], [2, 'I read it only at my start. I still say 1.', 'bad'], [2, 'After rollout restart, I say 2.', 'good']]],
    ['Somebody opens the envelope', [[1, 'My text looks secret: dGVh'], [1, 'With base64 --decode, everybody reads: tea', 'bad'], [2, 'So give the right to read Secrets to few people.', 'good']]]
  ] },
  '9-6': { title: 'The seller changes, the cupboard stays', intro: 'The database pod dies. What happens to the orders?', stops: ['Pod db-0', 'Claim', 'Volume'], runs: [
    ['With a claim', [[0, 'I write the order for rose tea.'], [2, 'I keep it.', 'good'], [0, 'I crash!', 'bad'], [1, 'The new db-0 gets the same volume.'], [0, 'Rose tea is still there.', 'good']]],
    ['Without a claim', [[0, 'I write the order inside myself.'], [0, 'I crash!', 'bad'], [0, 'I am new. Which orders?', 'bad']]],
    ['The node burns down', [[2, 'I was a folder on this node.', 'bad'], [1, 'I cannot find my volume.', 'bad'], [2, 'Only a backup in another place helps now.']]]
  ] },
  '9-7': { title: 'The festival begins', intro: 'More guests come. Watch how the shop grows.', stops: ['Guests', 'Autoscaler', 'Pods'], runs: [
    ['The rush', [[0, 'Very many of us want tea.'], [2, 'Two pods, 116% load.', 'bad'], [1, '2 x 116 / 60 = 3.9. I want 4.'], [2, 'Four pods, 59% each.', 'good']]],
    ['A pod hangs', [[2, 'Pod 2 does not answer /health.', 'bad'], [2, 'Readiness says no: no guests for pod 2.'], [0, 'We go to the others.', 'good'], [2, 'Liveness: pod 2 is started again.', 'good']]],
    ['Night', [[0, 'We go home.'], [1, 'I wait five minutes. Perhaps they return.'], [2, 'Two pods are enough again.', 'good']]]
  ] },
  '9-8': { title: 'At the reception', intro: 'All guests use one front door.', stops: ['Browser', 'Traefik', 'Service', 'Pod'], runs: [
    ['A known name', [[0, 'http://shop.localhost:8080/menu'], [1, 'shop.localhost: this belongs to api.'], [2, 'I have two ready pods.'], [3, 'Here is the menu.', 'good']]],
    ['An unknown name', [[0, 'http://tea.localhost:8080/menu'], [1, 'I have no rule for this name.'], [0, '404 page not found', 'bad']]],
    ['Nobody at work', [[0, 'http://shop.localhost:8080/menu'], [1, 'The rule fits. I ask the Service.'], [2, 'I have no ready pod.', 'bad'], [0, '503 Service Unavailable', 'bad']]]
  ] },
  '9-9': { title: 'A thief tries three doors', intro: 'Somebody got into the API. How far does he come?', stops: ['Thief', 'Cluster', 'Pod', 'Database'], runs: [
    ['An open house', [[0, 'I take the token from the pod.'], [1, 'Welcome, administrator.', 'bad'], [2, 'You are root here.', 'bad'], [3, 'Come in, all pods may.', 'bad']]],
    ['Closed doors', [[0, 'I look for a token.'], [2, 'There is none. And the disk is read-only.', 'good'], [0, 'From another pod, I try the database.'], [3, 'I answer only the API and the backup.', 'good']]],
    ['Karan from support', [[1, 'Karan may read logs.', 'good'], [2, 'Here are my logs.'], [1, 'Delete pods? Forbidden.', 'good']]]
  ] },
  '9-10': { title: 'One form, two orders', intro: 'The same chart makes the test shop and the real shop.', stops: ['Chart', 'Values', 'Cluster'], runs: [
    ['The test shop', [[0, '___ copies, host ___'], [1, '1 copy, test.localhost'], [2, 'Release api in test is ready.', 'good']]],
    ['The real shop', [[0, '___ copies, host ___'], [1, '2 copies, shop.localhost, with database'], [2, 'Release api in shop is ready.', 'good']]],
    ['A bad order', [[1, 'image.tag is 9.9'], [2, 'This image does not exist.', 'bad'], [0, 'I take out the old form again.'], [2, 'Rolled back. Revision 2 works.', 'good']]]
  ] },
  '9-11': { title: 'The strict chef', intro: 'Git is the recipe book. Argo CD tastes every pot.', stops: ['Git', 'Argo CD', 'Cluster'], runs: [
    ['The right way', [[0, 'New commit: 3 copies.'], [1, 'The cluster has 2. I change it.'], [2, 'Three copies.', 'good'], [1, 'Synced and Healthy.', 'good']]],
    ['Salt in secret', [[2, 'Somebody scaled me to 5 by hand.', 'bad'], [1, 'The book says 2.'], [2, 'Two copies again.', 'good']]],
    ['The recipe was bad', [[0, 'The last commit was a mistake.', 'bad'], [0, 'git revert: a new commit, with the old text.'], [1, 'I see it, and follow.'], [2, 'The old version runs again.', 'good']]]
  ] }
});
