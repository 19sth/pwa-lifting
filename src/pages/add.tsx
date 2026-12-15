import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { updatePageState } from "../redux/slicePage";
import { Button, TextField, Typography } from "@mui/material";
import MuTakoz from "../components/mutakoz";
import { addCeremony } from "../redux/sliceCeremony";
import { useNavigate } from "react-router-dom";

export default function Add() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(
      updatePageState({
        navItems: [],
        title: "Add",
      })
    );
  }, [dispatch]);

  return (
    <div>
      <MuTakoz />
      <TextField
        label="Ceremony Name"
        variant="outlined"
        className="w-full"
        autoComplete="off"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError("");
        }}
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
          const trimmed = name.trim();
          if (!trimmed) {
            setError("Enter a name.");
            return;
          }
          dispatch(addCeremony({ name: trimmed.toUpperCase() }));
          navigate(-1);
        }}
      >
        ADD CEREMONY
      </Button>
    </div>
  );
}
