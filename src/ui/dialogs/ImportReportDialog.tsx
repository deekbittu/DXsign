// Shown after an import that changed something: lists, in plain words, what looks
// different from the original file (replaced fonts, parts left out).
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Heading,
  Text,
} from '@adobe/react-spectrum';
import { useImportReportStore, type ImportReport } from '../../editor/actions/importReportStore';
import { messages } from '../messages';

const text = messages.exchange;

function ReportContent({
  report,
  onClose,
}: {
  readonly report: ImportReport;
  readonly onClose: () => void;
}) {
  return (
    <Dialog size="M">
      <Heading>{text.reportTitle(report.name)}</Heading>
      <Content>
        <Text>{text.reportIntro}</Text>
        <ul>
          {report.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Content>
      <ButtonGroup>
        <Button variant="accent" onPress={onClose} autoFocus>
          {text.reportClose}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

export function ImportReportDialog() {
  const report = useImportReportStore((state) => state.report);
  const close = () => {
    useImportReportStore.getState().show(null);
  };
  return (
    <DialogContainer onDismiss={close}>
      {report ? <ReportContent report={report} onClose={close} /> : null}
    </DialogContainer>
  );
}
