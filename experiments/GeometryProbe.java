import java.nio.file.Files;
import java.nio.file.Path;
import net.sourceforge.plantuml.FileFormat;
import net.sourceforge.plantuml.FileFormatOption;
import net.sourceforge.plantuml.SourceStringReader;

class GeometryProbe {
    public static void main(String[] args) throws Exception {
        for (String name : args) {
            var directory = Path.of("examples", name);
            var diagram = new SourceStringReader(Files.readString(directory.resolve("source.puml")));
            try (var output = Files.newOutputStream(directory.resolve("geometry.debug"))) {
                diagram.outputImage(output, new FileFormatOption(FileFormat.DEBUG));
            }
        }
    }
}
