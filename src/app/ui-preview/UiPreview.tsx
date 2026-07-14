"use client";

import { useState } from "react";
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardBody,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  Input,
  Modal,
  Pagination,
  ProductCardSkeleton,
  RadioGroup,
  Select,
  Skeleton,
  Spinner,
  StatusBadge,
  Textarea,
  Tooltip,
} from "@/components/ui";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section data-section={title} className="mb-10">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">
        {title}
      </h2>
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </section>
  );
}

export function UiPreview() {
  const [modalOpen, setModalOpen] = useState(false);
  const [radioValue, setRadioValue] = useState("standard");
  const [comboValue, setComboValue] = useState("");
  const [page, setPage] = useState(3);

  return (
    <div>
      <Section title="Button">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="link">Link</Button>
        <Button isLoading>Loading</Button>
        <Button size="xs">XS</Button>
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
      </Section>

      <Section title="Badge">
        <Badge>Default</Badge>
        <Badge variant="success" dot>
          Success
        </Badge>
        <Badge variant="warning" dot>
          Warning
        </Badge>
        <Badge variant="error">Error</Badge>
        <Badge variant="info">Info</Badge>
        <Badge variant="outline" size="sm">
          Outline sm
        </Badge>
        <StatusBadge status="fulfilled" />
        <StatusBadge status="cancelled" />
      </Section>

      <Section title="Card">
        <Card className="w-80">
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <CardDescription>Children-style header.</CardDescription>
          </CardHeader>
          <CardBody>Body content.</CardBody>
          <CardFooter>
            <Button size="sm">Action</Button>
          </CardFooter>
        </Card>
        <Card className="w-80" variant="elevated">
          <CardHeader
            title="Prop-style header"
            description="title/description/actions API"
            actions={<Badge variant="info">Info</Badge>}
          />
          <CardBody>Elevated variant.</CardBody>
        </Card>
      </Section>

      <Section title="Input / Textarea / Select">
        <Input
          label="Email"
          placeholder="you@company.com"
          hint="Business-user email."
          wrapperClassName="w-64"
        />
        <Input
          label="With error"
          error="This field is required."
          wrapperClassName="w-64"
        />
        <Textarea label="Notes" placeholder="Type here…" wrapperClassName="w-64" />
        <Select
          label="Status"
          placeholder="Pick one"
          defaultValue=""
          options={[
            { value: "complete", label: "Complete" },
            { value: "incomplete", label: "Incomplete" },
            { value: "cancelled", label: "Cancelled", disabled: true },
          ]}
          wrapperClassName="w-64"
        />
      </Section>

      <Section title="Checkbox / RadioGroup">
        <Checkbox label="Enable price override" description="Allows custom discounts." />
        <Checkbox label="Indeterminate" indeterminate defaultChecked />
        <RadioGroup
          name="shipping"
          label="Shipping"
          value={radioValue}
          onChange={setRadioValue}
          options={[
            { value: "standard", label: "Standard", description: "3–5 days" },
            { value: "express", label: "Express", description: "1–2 days" },
            { value: "pickup", label: "Pickup", disabled: true },
          ]}
        />
      </Section>

      <Section title="Alert">
        <div className="w-full space-y-2">
          <Alert variant="info" title="Heads up">
            Informational message.
          </Alert>
          <Alert variant="success">Order placed successfully.</Alert>
          <Alert variant="warning" dismissible>
            Token expires soon.
          </Alert>
          <Alert variant="error" title="Failed">
            Something went wrong.
          </Alert>
        </div>
      </Section>

      <Section title="Spinner / Skeleton">
        <Spinner size="xs" />
        <Spinner size="sm" />
        <Spinner size="md" />
        <Spinner size="lg" className="text-ink-400" />
        <div className="w-56">
          <Skeleton variant="text" lines={3} />
        </div>
        <Skeleton variant="circle" width={40} height={40} />
        <div className="w-56">
          <ProductCardSkeleton />
        </div>
      </Section>

      <Section title="Avatar">
        <Avatar fallback="Eshita Pareek" />
        <Avatar fallback="John Smith" size="lg" />
        <Avatar size="sm" />
        <AvatarGroup
          avatars={[
            { fallback: "A B" },
            { fallback: "C D" },
            { fallback: "E F" },
            { fallback: "G H" },
          ]}
          max={3}
        />
      </Section>

      <Section title="Breadcrumb">
        <Breadcrumb
          items={[
            { label: "Orders", href: "/orders" },
            { label: "ORDER123" },
          ]}
        />
      </Section>

      <Section title="Pagination">
        <Pagination currentPage={page} totalPages={12} onPageChange={setPage} />
      </Section>

      <Section title="Tooltip">
        <Tooltip content="Copy order id">
          <Button variant="outline" size="sm">
            Hover me
          </Button>
        </Tooltip>
        <Tooltip content="Right side" placement="right">
          <Badge variant="info">Right tooltip</Badge>
        </Tooltip>
      </Section>

      <Section title="Combobox">
        <Combobox
          label="Account"
          value={comboValue}
          onChange={setComboValue}
          placeholder="Search accounts…"
          options={[
            { value: "acme", label: "Acme Industrial" },
            { value: "globex", label: "Globex Corporation" },
            { value: "initech", label: "Initech" },
            { value: "umbrella", label: "Umbrella Supplies" },
          ]}
          wrapperClassName="w-64"
        />
      </Section>

      <Section title="Modal">
        <Button onClick={() => setModalOpen(true)}>Open modal</Button>
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Example modal"
          description="Escape or backdrop closes it."
          footer={
            <>
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setModalOpen(false)}>Confirm</Button>
            </>
          }
        >
          <p className="text-sm text-ink-600">
            Modal body content with scroll lock and focus handling.
          </p>
        </Modal>
      </Section>
    </div>
  );
}
