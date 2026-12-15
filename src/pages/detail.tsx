import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { IModal, updateModal, updatePageState } from "../redux/slicePage";
import { useNavigate, useParams } from "react-router-dom";
import { RootState } from "../redux/store";
import {
  deleteCeremony,
  openSession,
  removeWorkPiece,
} from "../redux/sliceCeremony";
import { Button, IconButton } from "@mui/material";
import { Delete } from "@mui/icons-material";
import MuTakoz from "../components/mutakoz";
import { distributeSets, formatAmount } from "../utils/progression";
import { ROUTE_PREFIX } from "../utils/constants";

export default function Detail() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const ceremonyId = Number.parseInt(id || "", 10);
  const ceremony = useSelector((state: RootState) =>
    state.ceremony.ceremonies.find((item) => item.id === ceremonyId)
  );
  const hasSession = useSelector((state: RootState) =>
    state.ceremony.activeSessions.some((session) => session.ceremonyId === ceremonyId)
  );

  useEffect(() => {
    if (!ceremony) {
      dispatch(
        updatePageState({
          navItems: [],
          title: "Ceremony",
        })
      );
      return;
    }
    dispatch(
      updatePageState({
        navItems: [
          {
            icon: "Add",
            link: `./add-piece/${ceremony.id}`,
          },
          {
            icon: "Delete",
            func: () => {
              dispatch(
                updateModal({
                  show: true,
                  title: "Deleting Ceremony",
                  text: `Do you really want to delete ceremony [${ceremony.name}]?`,
                  buttons: [
                    {
                      label: "Delete",
                      func: () => {
                        dispatch(deleteCeremony(ceremony.id));
                        dispatch(updateModal({ show: false } as IModal));
                        navigate(`${ROUTE_PREFIX}/`);
                      },
                    },
                  ],
                })
              );
            },
          },
        ],
        title: ceremony.name,
      })
    );
  }, [dispatch, navigate, ceremony]);

  if (!ceremony) {
    return <div className="font-light">This ceremony does not exist.</div>;
  }

  return (
    <div>
      <div className="text-2xl font-bold">{ceremony.name}</div>
      <MuTakoz />
      {ceremony.workPieces.length === 0 ? (
        <div className="font-light">Add a work piece to start a session.</div>
      ) : (
        <Button
          variant="contained"
          className="w-full"
          onClick={() => {
            dispatch(openSession(ceremony.id));
            navigate(`${ROUTE_PREFIX}/session/${ceremony.id}`);
          }}
        >
          {hasSession ? "CONTINUE SESSION" : "START SESSION"}
        </Button>
      )}
      <MuTakoz />
      {ceremony.workPieces.map((piece) => {
        const sets = distributeSets(piece.currentTotal, piece.progressStep, piece.setCount);
        return (
          <div key={piece.id} className="grid grid-cols-5 gap-1 border-b-4 mt-3 py-2">
            <div className="col-span-4">
              <div className="text-lg">{piece.description}</div>
              <div className="font-light">{sets.map(formatAmount).join(" · ")}</div>
              <div className="font-light">
                {formatAmount(piece.currentTotal)} total · step {formatAmount(piece.progressStep)}
              </div>
              {piece.consecutiveFailures > 0 ? (
                <div className="font-light">
                  {piece.consecutiveFailures} consecutive miss
                  {piece.consecutiveFailures === 1 ? "" : "es"}
                </div>
              ) : null}
            </div>
            <div className="col-span-1 text-center">
              <IconButton
                color="error"
                aria-label={`Delete ${piece.description}`}
                onClick={() => {
                  dispatch(
                    updateModal({
                      show: true,
                      title: "Deleting Work Piece",
                      text: `Do you really want to delete [${piece.description}]?`,
                      buttons: [
                        {
                          label: "Delete",
                          func: () => {
                            dispatch(
                              removeWorkPiece({
                                ceremonyId: ceremony.id,
                                workPieceId: piece.id,
                              })
                            );
                            dispatch(updateModal({ show: false } as IModal));
                          },
                        },
                      ],
                    })
                  );
                }}
              >
                <Delete />
              </IconButton>
            </div>
          </div>
        );
      })}
    </div>
  );
}
