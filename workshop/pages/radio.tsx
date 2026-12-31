import { Container, Radio } from "kitchn";
import { NextPage } from "next";
import React from "react";

const plans = ["starter", "pro"] as const;

const RadioPage: NextPage = () => {
  const [plan, setPlan] = React.useState("pro");

  return (
    <Container gap={15} style={{ maxWidth: 700, margin: "0 auto" }}>
      <Container>
        <p>{"uncontrolled"}</p>
        <fieldset style={{ border: "none", margin: 0, padding: 0 }}>
          <legend>{"Plan"}</legend>
          <Container gap={10}>
            {plans.map((value) => (
              <Radio
                key={value}
                name={"plan"}
                value={value}
                label={`${value}`}
                defaultChecked={value === "starter"}
              />
            ))}
          </Container>
        </fieldset>
      </Container>
      <Container>
        <p>{"controlled"}</p>
        <fieldset style={{ border: "none", margin: 0, padding: 0 }}>
          <legend>{"Plan"}</legend>
          <Container gap={10}>
            {plans.map((value) => (
              <Radio
                key={value}
                name={"plan-controlled"}
                value={value}
                label={`${value}`}
                checked={plan === value}
                onChange={() => setPlan(value)}
              />
            ))}
          </Container>
        </fieldset>
      </Container>
    </Container>
  );
};

export default RadioPage;
