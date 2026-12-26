----------------------------- MODULE Headls -----------------------------
EXTENDS Naturals, FiniteSets
CONSTANT Unsafe
Tasks == {1,2}
Reviewers == {3,4}
VARIABLES head, enabled, rev, evidence, staged, history
vars == <<head, enabled, rev, evidence, staged, history>>
Basis(i) == <<head, enabled, rev[i]>>
Empty == [checked |-> <<>>, request |-> <<>>, votes |-> {}]
Init ==
 /\ head = 0 /\ enabled = TRUE
 /\ rev = [i \in Tasks |-> 0]
 /\ evidence = [i \in Tasks |-> Empty]
 /\ staged = [i \in Tasks |-> <<>>]
 /\ history = {}
Open(i) == i \notin history
Save(i) ==
 /\ Open(i) /\ rev[i] < 2
 /\ rev' = [rev EXCEPT ![i] = @ + 1]
 /\ evidence' = [evidence EXCEPT ![i] = Empty]
 /\ UNCHANGED <<head,enabled,staged,history>>
Test(i) ==
 /\ Open(i) /\ rev[i] > 0
 /\ evidence' = [evidence EXCEPT ![i] = [Empty EXCEPT !.checked = Basis(i)]]
 /\ UNCHANGED <<head,enabled,rev,staged,history>>
Submit(i) ==
 /\ Open(i) /\ evidence[i].checked = Basis(i)
 /\ evidence' = [evidence EXCEPT ![i].request = Basis(i)]
 /\ UNCHANGED <<head,enabled,rev,staged,history>>
Approve(i,r) ==
 /\ Open(i) /\ enabled /\ r # i
 /\ evidence[i].checked = Basis(i) /\ evidence[i].request = Basis(i)
 /\ evidence' = [evidence EXCEPT ![i].votes = @ \cup {r}]
 /\ UNCHANGED <<head,enabled,rev,staged,history>>
Ready(i) ==
 /\ enabled /\ rev[i] > 0 /\ evidence[i].checked = Basis(i)
 /\ evidence[i].request = Basis(i) /\ evidence[i].votes = Reviewers
Stage(i) ==
 /\ Open(i) /\ Ready(i)
 /\ staged' = [staged EXCEPT ![i] = Basis(i)]
 /\ UNCHANGED <<head,enabled,rev,evidence,history>>
Commit(i) ==
 /\ Open(i) /\ staged[i] # <<>>
 /\ Unsafe \/ (staged[i] = Basis(i) /\ Ready(i))
 /\ head' = head + 1 /\ history' = history \cup {i}
 /\ UNCHANGED <<enabled,rev,evidence,staged>>
Revoke ==
 /\ enabled /\ enabled' = FALSE
 /\ UNCHANGED <<head,rev,evidence,staged,history>>
Next == Revoke \/ \E i \in Tasks :
 Save(i) \/ Test(i) \/ Submit(i) \/ Stage(i) \/ Commit(i)
 \/ (\E r \in Reviewers : Approve(i,r))
Spec == Init /\ [][Next]_vars
Atomic == head = Cardinality(history)
Gated == \A i \in Tasks :
 /\ (evidence[i].request # <<>> => evidence[i].checked = evidence[i].request)
 /\ (evidence[i].votes # {} => evidence[i].request # <<>>)
 /\ evidence[i].votes \subseteq (Reviewers \ {i})
Current == [][\A i \in history' \ history :
 (Ready(i) /\ staged[i] = Basis(i))]_vars
CAS == [][\A i \in history' \ history : staged[i][1] = head]_vars
=============================================================================
