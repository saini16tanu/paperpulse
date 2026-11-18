/**
 * App-wide state:
 *   - status   : { db, aiEnabled, mode } from /api/status (for the Demo badge)
 *   - subjects : list of supported subjects (from syllabus files)
 *   - subject  : the subject the user is looking at (saved in localStorage)
 */
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const SubjectContext = createContext(null);
const STORAGE_KEY = 'paperpulse.subject';

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null; // private mode or bad value: just use the default
  }
}

export function SubjectProvider({ children }) {
  const [status, setStatus] = useState(null);
  const [statusError, setStatusError] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [subject, setSubjectState] = useState(loadSaved);

  useEffect(() => {
    api.status().then(setStatus).catch(setStatusError);
    api
      .subjects()
      .then((list) => {
        setSubjects(list);
        // Pick the first subject if nothing (or something unknown) was saved
        setSubjectState((current) =>
          current && list.some((s) => s.university === current.university && s.subjectCode === current.subjectCode)
            ? current
            : list[0] || null
        );
      })
      .catch(setStatusError);
  }, []);

  const setSubject = (s) => {
    setSubjectState(s);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ university: s.university, subjectCode: s.subjectCode, subjectName: s.subjectName }));
    } catch {
      /* storage not available: selection just will not be remembered */
    }
  };

  return (
    <SubjectContext.Provider value={{ status, statusError, subjects, subject, setSubject }}>{children}</SubjectContext.Provider>
  );
}

export const useSubject = () => useContext(SubjectContext);
