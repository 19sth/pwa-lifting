import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updatePageState } from "../redux/slicePage";
import { useNavigate, useParams } from "react-router-dom";
import { RootState } from "../redux/store";
import { finishSession, toggleSet } from "../redux/sliceCeremony";
import { Button, Checkbox, List, ListItemButton, ListItemText } from "@mui/material";
import MuTakoz from "../components/mutakoz";
import { distributeSets, formatAmount } from "../utils/progression";
import { ROUTE_PREFIX } from "../utils/constants";

export default function Session() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const ceremonyId = Number.parseInt(id || "", 10);
  const ceremony = useSelector((state: RootState) =>
    state.ceremony.ceremonies.find((item) => item.id === ceremonyId)
  );
  const session = useSelector((state: RootState) =>
    state.ceremony.activeSessions.find((item) => item.ceremonyId === ceremonyId)
  );

  useEffect(() => {
    dispatch(
      updatePageState({
        navItems: ceremony
          ? [
              {
                icon: "List",
                link: `./detail/${ceremony.id}`,
              },
            ]
          : [],
        title: "Session",
      })
    );
  }, [dispatch, ceremony]);

  if (!ceremony || !session) {
    return (
      <div>
        <div className="font-light">This session is not open.</div>
        <MuTakoz />
        <Button
          variant="contained"
          onClick={() => {
            navigate(ceremony ? `${ROUTE_PREFIX}/detail/${ceremony.id}` : `${ROUTE_PREFIX}/`);
          }}
        >
          BACK
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="text-2xl font-bold">{ceremony.name}</div>
      <MuTakoz height="1rem" />
      <div className="font-light">
        Check each set you finish. The piece goes up by one step only when every set is
        checked. Two misses in a row bring it down by one step.
      </div>
      <MuTakoz />
      {session.checks.map((checks) => {
        const piece = ceremony.workPieces.find((item) => item.id === checks.workPieceId);
        if (!piece) {
          return null;
        }
        const sets = distributeSets(piece.currentTotal, piece.progressStep, piece.setCount);
        return (
          <div key={piece.id} className="mb-6">
            <div className="text-xl font-bold">{piece.description}</div>
            <div className="font-light">{formatAmount(piece.currentTotal)} total</div>
            <List disablePadding>
              {sets.map((amount, index) => (
                <ListItemButton
                  key={`${piece.id}_${index}`}
                  className="border-b-4"
                  onClick={() => {
                    dispatch(
                      toggleSet({
                        ceremonyId: ceremony.id,
                        workPieceId: piece.id,
                        setIndex: index,
                      })
                    );
                  }}
                  role="checkbox"
                  aria-checked={!!checks.checked[index]}
                  aria-label={`${piece.description} set ${index + 1}`}
                >
                  <Checkbox
                    checked={!!checks.checked[index]}
                    tabIndex={-1}
                    disableRipple
                    sx={{ pointerEvents: "none" }}
                    inputProps={{ "aria-hidden": true, tabIndex: -1 }}
                  />
                  <ListItemText primary={`Set ${index + 1}`} />
                  <div className="text-xl font-bold">{formatAmount(amount)}</div>
                </ListItemButton>
              ))}
            </List>
          </div>
        );
      })}
      <MuTakoz height={"5rem"} />
      <Button
        variant="contained"
        className="w-full"
        onClick={() => {
          dispatch(finishSession(ceremony.id));
          navigate(`${ROUTE_PREFIX}/detail/${ceremony.id}`, { replace: true });
        }}
      >
        FINISH SESSION
      </Button>
    </div>
  );
}
