/* Stage 8: one simple, animated example for each lesson. Same shape as demos-00.js. */
Object.assign(DQ.demos = DQ.demos || {}, {
  '8-1': { title: 'The order from the menu', intro: 'You write one wish: a bucket with old versions.', stops: ['Your file', 'Terraform', 'State', 'Cloud'], runs: [
    ['The first apply', [[0, 'I want a bucket with versions.'], [1, 'I look into my notes.'], [2, 'Empty. I know nothing yet.'], [3, 'Here is your new bucket.', 'good'], [2, 'I write down its id.', 'good']]],
    ['Apply once more', [[0, 'I want a bucket with versions.'], [2, 'I know this one.'], [3, 'It is exactly like that.'], [1, 'No changes. I do nothing.', 'good']]],
    ['A script, run twice', [[0, 'Step 1: make a bucket.'], [3, 'It already exists. Error!', 'bad'], [0, 'I stop in the middle.', 'bad']]]
  ] },
  '8-2': { title: 'One block, many subnets', intro: 'The block for the subnet is written once.', stops: ['Map', 'for_each', 'Network'], runs: [
    ['Four entries', [[0, 'public-a, public-b, private-a, private-b'], [1, 'I repeat the block four times.'], [2, 'Four subnets, at the same time.', 'good']]],
    ['Add public-c', [[0, 'One more line: public-c.'], [1, 'The other four stay. One is new.'], [2, 'Now I have five.', 'good']]],
    ['With numbers: remove the first', [[0, 'Number 0 is gone.'], [1, 'So 1 becomes 0, 2 becomes 1, 3 becomes 2.', 'bad'], [2, 'You build three healthy subnets again!', 'bad']]]
  ] },
  '8-3': { title: 'Two people, one state', intro: 'Meena and Ravi both want to change the shop.', stops: ['Meena', 'Ravi', 'Lock', 'State'], runs: [
    ['With a lock', [[0, 'terraform apply'], [2, 'Locked by meena.'], [1, 'terraform apply. Oh, I must wait.'], [3, 'I have the changes of Meena.', 'good'], [2, 'Open again.'], [1, 'Now it is my turn. I see her changes.', 'good']]],
    ['Without a lock', [[0, 'terraform apply'], [1, 'terraform apply, at the same time.'], [3, 'I write what Meena did.'], [3, 'I write what Ravi did, over it.', 'bad'], [0, 'My server is forgotten, but it still costs money.', 'bad']]],
    ['Somebody clicks', [[1, 'I switch the versions off in the browser.'], [3, 'I say: on. The cloud says: off.', 'bad'], [0, 'The plan shows me this. I put it back.', 'good']]]
  ] },
  '8-4': { title: 'The repair that reaches everybody', intro: 'A firewall has a mistake.', stops: ['Module', 'Test', 'dev', 'prod'], runs: [
    ['One module', [[0, 'I repair the port here, once.'], [1, '3 passed.', 'good'], [2, 'I get it first.', 'good'], [3, 'I get it after the review.', 'good']]],
    ['Two copies', [[2, 'Ravi repairs me.', 'good'], [3, 'And me? Ravi forgets me.', 'bad'], [3, 'I stay open for the whole world.', 'bad']]],
    ['A typing mistake', [[0, 'Port 5433. Oops.'], [1, 'The database listens on port 5432. Failed!', 'bad'], [3, 'I never noticed anything.', 'good']]]
  ] },
  '8-5': { title: 'The checklist', intro: 'Ansible goes through the list, on each server.', stops: ['Playbook', 'New server', 'Old server'], runs: [
    ['The first run', [[0, 'Nginx is installed.'], [1, 'It was missing. changed', 'good'], [2, 'I have it already. ok', 'good']]],
    ['The second run', [[0, 'The same list again.'], [1, 'ok. changed=0', 'good'], [2, 'ok. changed=0', 'good']]],
    ['Somebody broke the page', [[2, 'My page says "broken".', 'bad'], [0, 'The list says how it must be.'], [2, 'Only this one file is repaired. changed=1', 'good'], [1, 'Nothing to do here. ok', 'good']]]
  ] },
  '8-6': { title: 'Who rings the bell?', intro: 'Nginx reads its settings only when somebody tells it to.', stops: ['Template', 'Task', 'Handler', 'Nginx'], runs: [
    ['A new port', [[0, 'Port 9090 goes into the gap.'], [1, 'The file is different. changed'], [2, 'Somebody called me: reload!'], [3, 'I answer on 9090.', 'good']]],
    ['Nothing new', [[0, 'Port 9090 again.'], [1, 'The file is the same. ok'], [2, 'Nobody calls me. I sleep.', 'good'], [3, 'I work without a break.', 'good']]],
    ['notify is missing', [[0, 'Port 9191!'], [1, 'The file is new. changed'], [2, 'Nobody called me.', 'bad'], [3, 'I still answer on 9090.', 'bad']]]
  ] }
});
