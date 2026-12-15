import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updatePageState } from "../redux/slicePage";
import { Button, TextField, Typography } from "@mui/material";
import MuTakoz from "../components/mutakoz";
import { addWorkPiece } from "../redux/sliceCeremony";
import { useNavigate, useParams } from "react-router-dom";
import { RootState } from "../redux/store";
import { validateWorkPiece } from "../utils/progression";
import { ROUTE_PREFIX } from "../utils/constants";

function parseNumber(raw: string): number {
  if (raw.trim() === "") {
    return Number.NaN;
  }
  return Number(raw);
}

export default function AddPiece() {
  const navigate = useNavigate();
  const { id } = useParams();
  const ceremonyId = Number.parseInt(id || "", 10);
  const ceremony = useSelector((state: RootState) =>
    state.ceremony.ceremonies.find((item) => item.id === ceremonyId)
  );
  const [description, setDescription] = useState("");
  const [initialProgress, setInitialProgress] = useState("");
  const [progressStep, setProgressStep] = useState("");
  const [setCount, setSetCount] = useState("");
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(
      updatePageState({
        navItems: [],
        title: "Add Work Piece",
      })
    );
  }, [dispatch]);

  if (!ceremony) {
    return <div className="font-light">This ceremony does not exist.</div>;
  }

  return (
    <div>
      <div className="text-2xl font-bold">{ceremony.name}</div>
      <MuTakoz />
      <TextField
        label="Description"
        variant="outlined"
        className="w-full"
        autoComplete="off"
        value={description}
        onChange={(e) => {
          setDescription(e.target.value);
          setError("");
        }}
      />
      <MuTakoz />
      <TextField
        label="Initial Progress"
        variant="outlined"
        className="w-full"
        type="number"
        autoComplete="off"
        value={initialProgress}
        onChange={(e) => {
          setInitialProgress(e.target.value);
          setError("");
        }}
        inputProps={{ inputMode: "decimal", step: "any" }}
      />
      <MuTakoz />
      <TextField
        label="Progress Step"
        variant="outlined"
        className="w-full"
        type="number"
        autoComplete="off"
        value={progressStep}
        onChange={(e) => {
          setProgressStep(e.target.value);
          setError("");
        }}
        inputProps={{ inputMode: "decimal", step: "any" }}
      />
      <MuTakoz />
      <TextField
        label="Set Count"
        variant="outlined"
        className="w-full"
        type="number"
        autoComplete="off"
        value={setCount}
        onChange={(e) => {
          setSetCount(e.target.value);
          setError("");
        }}
        inputProps={{ inputMode: "numeric", step: "1" }}
      />
      {error ? (
        <>
          <MuTakoz />
          <Typography color="error">{error}</Typography>
        </>
      ) : null}
      <MuTakoz height={"5rem"} />
      <Button
        variant="contained"
        className="w-full"
        onClick={() => {
          const parsedSetCount = parseNumber(setCount);
          const message = validateWorkPiece({
            description,
            initialProgress: parseNumber(initialProgress),
            progressStep: parseNumber(progressStep),
            setCount: parsedSetCount,
          });
          if (message) {
            setError(message);
            return;
          }
          dispatch(
            addWorkPiece({
              ceremonyId: ceremony.id,
              description,
              initialProgress: parseNumber(initialProgress),
              progressStep: parseNumber(progressStep),
              setCount: parsedSetCount,
            })
          );
          navigate(`${ROUTE_PREFIX}/detail/${ceremony.id}`);
        }}
      >
        ADD WORK PIECE
      </Button>
    </div>
  );
}
