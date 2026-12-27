# headls design draft

we need to specc the interface of headls to allow it to be in the vision we talked about for lastware. 
headls will be the "git" , but we need it to be more like github as a cli rather than just git. 

so it'll have native things like :
- instead of branch => task
- there are not "branches" or environments. there's just main, but it's hidden away from the user , they don't see it or deal with the concept. main is always up to date and working, but other tasks have the job (via agents and static resolution) to be always up to date with main at any given point, and signal a conflict to the task owner if it happens
- a task is created, assigned, asks for review, accepted (merged back into main) or rejected (sent back to work), or in some cases closed (not merged but not working anymore, like closing an issue). 
- a task is more akin to an issue with a branch. 
- a task can have sub tasks
- there is a notion of "permissions" for CRUD on any file/dir. CRUF will become "read, write", -
  - writing to a dir means being able to add files to it or delete it or anything
  - reading, is just being able to see things
- permissions are managed for each file through cascading rules from dirs to children
- teams exist. a team is a group of people that have certain rights, for example the CEO can have "read / write" permission to the finance team whilst not being in the team.
- the finance "team" can "own" a dir, that is ONLY visible to them and no one else in the team, which to them just looks "locked" , neother them or their agents can see it. 
- agentic identity is a first citizen experience, "jack's agent" for example. every person has agentic access to their own scopes. 
- there is a TEST hook, a bunch of rules to execute before any change, the test hook can be generic (like normal testing) or can be global to the company (brand tone of voice), or can be specific to a task (the attached to the task as "acceptance test") 
- there is a organizer/librariran/bureaucrat hook (name tbd) that checks if files are up to standard of the repo structure. this hook is a gatekeeper usually to prune and groom the org's strucutre (later contextrie will hook into this)
  - a repo is called "organization" 
- there is a "creator" hook, that has receipes on how to do repeated work, or any sort of work, like "workflow" engine, that gets registered in the repo (later for agent recipes)
- History: instead of commits and branch commit history, we can see "history" under each branch, this will have def attribution either person or person's agent has done something, like git blame. we can revert things, we should come with a more serious word to it than "undo" tho.
- Reviews: a task requires writing the review rules when creating it , it comes with the acceptance test, and comes with the reviewers list. ofc this means a person can click on a button and see all their pending reviews, where they can leave comments on the files, that ARE NOT SPECIFIC to the review like github
- comments are a first-class citizen here in this system. people and agents can write comments on files. if a file is a text file, people can even write comments to specific lines and specific substrings. comments become like a linear thread with the replies there. they are always present in the history, until one is closed by someone with the authority to do so. a closed comment doesn't disappear or get deleted, just gets ghost archived, but still visible there. 
- tasks can have a feature of "lock" on a certain file/dir, i.e. someone can lock a file/dir where they are the only concurent editor on it to avoid conflicts. 
- we'll need somehow a place to save session history for further training and tracking in the system of record later.
- CHANNELS: big feature, channels could be public, could be private, could be associated to teams, or associated to custom groups, they follow the same system of access permisssions. a channel between 2 people, is by always private to only them both and by default considered a DM. 
- hooks: cascading ofc
- storage: for now let's treat it as local, we'll add the "remote" feature later, so origin local. and origin remote. if there's a remote and internet is enabled, syncing up and down is running in the background by default. 