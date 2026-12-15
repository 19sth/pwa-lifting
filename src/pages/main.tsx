import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updatePageState } from "../redux/slicePage";
import { List, ListItemButton, ListItemText } from "@mui/material";
import { Link } from "react-router-dom";
import { RootState } from "../redux/store";

export default function Main() {
  const ceremonies = useSelector(
    (rootState: RootState) => rootState.ceremony?.ceremonies ?? []
  );
  const activeSessions = useSelector(
    (rootState: RootState) => rootState.ceremony?.activeSessions ?? []
  );
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(
      updatePageState({
        navItems: [
          { icon: "ImportExport", link: "./importexport" },
          { icon: "Add", link: "./add" },
        ],
        title: "",
      })
    );
  }, [dispatch]);

  if (ceremonies.length === 0) {
    return <div className="font-light">No ceremonies yet.</div>;
  }

  return (
    <div>
      <List>
        {ceremonies.map((ceremony) => {
          const inSession = activeSessions.some(
            (session) => session.ceremonyId === ceremony.id
          );
          const count = ceremony.workPieces.length;
          const pieces = `${count} work piece${count === 1 ? "" : "s"}`;
          return (
            <Link key={`ceremony_item_${ceremony.id}`} to={`./detail/${ceremony.id}`}>
              <ListItemButton>
                <ListItemText
                  primary={ceremony.name}
                  secondary={inSession ? `${pieces} · session in progress` : pieces}
                />
              </ListItemButton>
            </Link>
          );
        })}
      </List>
    </div>
  );
}
